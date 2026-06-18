'use client';

import Link from 'next/link';
import { Button } from '@zylnio/ui';
import { Check, X } from 'lucide-react';

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: '/month',
    description: 'Perfect for getting started',
    cta: 'Get Started',
    href: '/signup',
    features: [
      { name: 'Learning Spaces', value: '3', included: true },
      { name: 'AI Tutor Messages', value: '20/day', included: true },
      { name: 'Quiz Generation', value: 'Basic (MCQ)', included: true },
      { name: 'Flashcard Generation', value: 'Unlimited', included: true },
      { name: 'Spaced Repetition', value: 'Basic', included: true },
      { name: 'Mastery Tracking', value: 'Basic', included: true },
      { name: 'Study Groups', value: '3 members', included: true },
      { name: 'Shared Notes', included: false },
      { name: 'Group Discussions', included: false },
      { name: 'Advanced Analytics', included: false },
      { name: 'Certificates', value: 'Basic', included: true },
      { name: 'Admin Dashboard', included: false },
    ],
  },
  {
    name: 'Pro',
    price: '$19',
    period: '/month',
    description: 'For serious learners',
    popular: true,
    cta: 'Start Free Trial',
    href: '/signup',
    features: [
      { name: 'Learning Spaces', value: 'Unlimited', included: true },
      { name: 'AI Tutor Messages', value: 'Unlimited', included: true },
      { name: 'Quiz Generation', value: 'All types + Interleaved', included: true },
      { name: 'Flashcard Generation', value: 'Unlimited', included: true },
      { name: 'Spaced Repetition', value: 'Full', included: true },
      { name: 'Mastery Tracking', value: 'Full', included: true },
      { name: 'Study Groups', value: '10 members', included: true },
      { name: 'Shared Notes', included: true },
      { name: 'Group Discussions', included: true },
      { name: 'Advanced Analytics', included: true },
      { name: 'Certificates', value: 'Branded', included: true },
      { name: 'Admin Dashboard', included: false },
    ],
  },
  {
    name: 'Enterprise',
    price: '$99',
    period: '/month',
    description: 'For teams and organizations',
    cta: 'Contact Sales',
    href: '/signup',
    features: [
      { name: 'Learning Spaces', value: 'Unlimited', included: true },
      { name: 'AI Tutor Messages', value: 'Unlimited', included: true },
      { name: 'Quiz Generation', value: 'All types + Custom', included: true },
      { name: 'Flashcard Generation', value: 'Unlimited', included: true },
      { name: 'Spaced Repetition', value: 'Full + Analytics', included: true },
      { name: 'Mastery Tracking', value: 'Full + Export', included: true },
      { name: 'Study Groups', value: 'Unlimited', included: true },
      { name: 'Shared Notes', included: true },
      { name: 'Group Discussions', included: true },
      { name: 'Advanced Analytics', included: true },
      { name: 'Certificates', value: 'Custom Branded', included: true },
      { name: 'Admin Dashboard', included: true },
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-bold text-primary-foreground">Z</span>
            </div>
            <span className="text-xl font-bold">Zylnio</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">
              Log in
            </Link>
            <Button asChild>
              <Link href="/signup">Sign up</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="container py-20">
        <div className="text-center">
          <h1 className="text-4xl font-bold">Simple, transparent pricing</h1>
          <p className="mt-2 text-muted-foreground">
            Start free. Upgrade when you need more.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-xl border bg-card p-6 ${
                plan.popular ? 'ring-2 ring-primary shadow-lg' : ''
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most Popular
                </div>
              )}
              <div className="text-center">
                <h2 className="text-xl font-bold">{plan.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <div className="mt-4">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
              </div>

              <Button className="mt-6 w-full" variant={plan.popular ? 'default' : 'outline'} asChild>
                <Link href={plan.href}>{plan.cta}</Link>
              </Button>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature.name} className="flex items-center gap-2 text-sm">
                    {feature.included ? (
                      <Check className="h-4 w-4 shrink-0 text-green-500" />
                    ) : (
                      <X className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className={feature.included ? '' : 'text-muted-foreground'}>
                      {feature.name}
                      {feature.value && !feature.included === false ? (
                        <span className="ml-1 text-muted-foreground">({feature.value})</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
