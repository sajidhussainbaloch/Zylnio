'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Card, CardHeader, CardContent, Badge, toast } from '@zylnio/ui';
import { AppShell } from '@/components/layout';
import { createClient } from '@/lib/supabase';
import { Eye, EyeOff, Check, X, AlertTriangle, Plus, Trash2, RefreshCw, Key, ArrowRightLeft } from 'lucide-react';

interface KeyEntry {
  id: string;
  key: string;
  masked: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [newKey, setNewKey] = useState('');
  const [keys, setKeys] = useState<KeyEntry[]>([]);
  const [showApiKey, setShowApiKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<'idle' | 'testing' | 'valid' | 'invalid'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState('');

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }

      setName(user.user_metadata?.name ?? '');
      setBio(user.user_metadata?.bio ?? '');

      const { data: settings } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (settings?.minimax_keys) {
        const storedKeys = settings.minimax_keys as string[];
        setKeys(storedKeys.map((k, i) => ({
          id: `${i}`,
          key: k,
          masked: maskKey(k),
        })));
      }
      setIsLoading(false);
    }
    loadProfile();
  }, []);

  const maskKey = (key: string) => {
    if (key.length <= 8) return '••••';
    return key.slice(0, 4) + '••••' + key.slice(-4);
  };

  const addKey = () => {
    if (!newKey.trim()) return;
    setKeys(prev => [...prev, { id: Date.now().toString(), key: newKey.trim(), masked: maskKey(newKey.trim()) }]);
    setNewKey('');
  };

  const removeKey = (id: string) => {
    setKeys(prev => prev.filter(k => k.id !== id));
  };

  const testConnection = async () => {
    if (keys.length === 0) {
      setKeyStatus('invalid');
      setStatusMessage('No API keys added');
      return;
    }
    setKeyStatus('testing');
    setStatusMessage('Testing connection...');

    try {
      const res = await fetch('https://opencode.ai/zen/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${keys[0]?.key ?? ''}`,
        },
        body: JSON.stringify({
          model: 'deepseek-v4-flash-free',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Hi' }],
        }),
      });

      if (res.ok) {
        setKeyStatus('valid');
        setStatusMessage('Connection successful');
      } else {
        setKeyStatus('invalid');
        setStatusMessage(`Failed: ${res.status}`);
      }
    } catch {
      setKeyStatus('invalid');
      setStatusMessage('Connection failed');
    }

    setTimeout(() => { setKeyStatus('idle'); setStatusMessage(''); }, 4000);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.auth.updateUser({ data: { name, bio } });

    const { error } = await supabase.from('user_settings').upsert({
      user_id: user.id,
      minimax_keys: keys.map(k => k.key),
      updated_at: new Date().toISOString(),
    });

    if (error) toast.error('Failed to save settings');
    else toast.success('Settings saved');
    setIsSaving(false);
  };

  const handleDeleteAccount = async () => {
    const { error } = await supabase.rpc('delete_user_account');
    if (error) { toast.error('Failed to delete account'); return; }
    toast.success('Account deleted');
    router.push('/');
  };

  if (isLoading) {
    return (
      <AppShell title="Settings">
        <div className="flex items-center justify-center p-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Settings">
      <div className="mx-auto max-w-2xl space-y-8 p-6">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Profile</h2>
            <p className="text-sm text-muted-foreground">Update your name and bio</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Full name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[80px]"
                placeholder="Tell us about yourself"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">DeepSeek V4 Flash Free — API Keys</h2>
            <p className="text-sm text-muted-foreground">
              Add up to 5 API keys. They cycle automatically to avoid rate limits. Failed keys are skipped for 60s.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {keys.length > 0 && (
              <div className="space-y-2">
                {keys.map((entry, i) => (
                  <div key={entry.id} className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2">
                    <Key className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="flex-1 font-mono text-sm truncate">{entry.masked}</span>
                    <Badge variant="secondary" className="shrink-0 text-[10px]">#{i + 1}</Badge>
                    <button
                      type="button"
                      onClick={() => removeKey(entry.id)}
                      className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  type={showApiKey ? 'text' : 'password'}
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="eyJhbGciOi..."
                  className="pr-16"
                  onKeyDown={(e) => { if (e.key === 'Enter') addKey(); }}
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="p-1 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={addKey} disabled={!newKey.trim()} className="shrink-0">
                <Plus className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={testConnection} disabled={keys.length === 0 || keyStatus === 'testing'} className="shrink-0">
                {keyStatus === 'testing' ? <RefreshCw className="h-4 w-4 animate-spin" /> :
                 keyStatus === 'valid' ? <Check className="h-4 w-4 text-green-500" /> :
                 keyStatus === 'invalid' ? <X className="h-4 w-4 text-red-500" /> : 'Test'}
              </Button>
            </div>
            {statusMessage && (
              <p className={`text-xs ${keyStatus === 'valid' ? 'text-green-500' : keyStatus === 'invalid' ? 'text-red-500' : 'text-muted-foreground'}`}>
                {statusMessage}
              </p>
            )}
            {keys.length > 1 && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ArrowRightLeft className="h-3 w-3" />
                <span>{keys.length} keys cycling on rate limit</span>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={isSaving} className="min-w-[120px]">
            {isSaving ? 'Saving...' : 'Save settings'}
          </Button>
        </div>

        <Card className="border-destructive/50">
          <CardHeader>
            <h2 className="text-lg font-semibold text-destructive">Danger zone</h2>
          </CardHeader>
          <CardContent>
            {!showDeleteConfirm ? (
              <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>
                <AlertTriangle className="mr-2 h-4 w-4" /> Delete account
              </Button>
            ) : (
              <div className="space-y-3 rounded-lg border border-destructive/50 bg-destructive/5 p-4">
                <p className="text-sm font-medium">Are you sure?</p>
                <p className="text-sm text-muted-foreground">This action is irreversible. All your data will be permanently deleted.</p>
                <Input value={deleteEmail} onChange={(e) => setDeleteEmail(e.target.value)} placeholder="Type your email to confirm" />
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => { setShowDeleteConfirm(false); setDeleteEmail(''); }}>Cancel</Button>
                  <Button variant="destructive" onClick={handleDeleteAccount} disabled={!deleteEmail}>Permanently delete</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
