MuktaCapital.Web/
├── public/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   │
│   ├── api/                 axios client, interceptors
│   ├── routes/              router, ProtectedRoute, RoleRoute
│   ├── store/               auth state (token, user, role)
│   ├── types/               shared TypeScript types
│   ├── hooks/               shared hooks
│   ├── lib/                 helpers (IST date format, constants)
│   ├── assets/
│   ├── styles/
│   │
│   ├── components/
│   │   ├── ui/              Button, Input, Modal, Table
│   │   ├── layout/          Sidebar, Navbar, MainLayout
│   │   └── common/          Loader, ErrorMessage
│   │
│   └── features/            backend ke controllers jaisa, ek feature ek folder
│       ├── auth/            pages, components, api, hooks, types
│       ├── dashboard/
│       ├── brokers/
│       ├── strategies/
│       ├── backtest/
│       ├── orders/
│       ├── portfolio/
│       └── risk/            kill switch
│
├── .env.development
├── .env.production
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json