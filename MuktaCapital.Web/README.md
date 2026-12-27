# MuktaCapital React UI Design System

This project now has a centralized, reusable foundation for trader, admin, viewer, and super-admin screens. Existing routes, authentication, API clients, and feature pages remain in place; migrate feature UI incrementally by importing from `src/design-system`.

## Structure

```text
src/design-system/                 semantic design tokens and barrel exports
src/components/ui/                 shared controls, overlays, and data display
src/components/trading/            trading-specific primitives
src/components/layout/             application shell and navigation
src/features/                      feature pages, APIs, and business logic
src/hooks/                         shared hooks
src/__tests__/                     component and behavior tests (planned)
```

## Components currently available

- Controls: `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `Label`, `FormField`
- Feedback: `Badge`, `Avatar`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorState`, `LoadingState`
- Data: `Table`, `Pagination`, `SearchInput`
- Overlays: `Modal`, `ConfirmDialog`, `Drawer`, `Tooltip`
- Trading: `PriceDisplay`, `ProfitLoss`, `MarketStatus`, `RiskIndicator`, `StrategyCard`, `OrderForm`, `PositionTable`

Example:

```tsx
import { Button, FormField, Input, PriceDisplay } from '../design-system';

<FormField id="fldSymbol" label="Symbol">
  <Input id="txtSymbol" name="symbol" required />
</FormField>
<Button id="btnPlaceOrder" variant="primary">Place order</Button>
<PriceDisplay value={125.5} />
```

IDs are optional. Components omit the DOM `id` attribute when `id` is null or undefined and never infer `name` from `id`.

## Theme and tokens

Tailwind semantic colors follow the existing `.dark` class convention. `src/design-system/tokens.ts` centralizes common colors, typography, spacing, control height, radius, border, surface, and focus styles. Use the existing `useTheme` hook for theme switching.

## Dependencies

The system reuses existing React, TypeScript, Tailwind CSS v4, and Lucide React dependencies. No duplicate UI framework was added.

## Commands

```bash
npm run dev
npm run build
npm run lint
```

Vitest and React Testing Library are not installed/configured yet. Add them before running component tests; component tests are the next setup step. Existing business logic and API integrations should stay in feature modules while pages adopt these UI primitives.
