# MuktaCapital

An algorithmic trading platform built with **.NET 10** and **Clean Architecture**. It connects to Indian brokers, runs trading strategies, applies risk checks, and places orders automatically.

> **Status:** Early development. The solution structure is in place and features are being built step by step. See the [Roadmap](#roadmap).

> **Disclaimer:** This software is for educational and personal use. Trading in financial markets involves substantial risk of loss. The authors are not responsible for any financial losses. Always test with paper trading first, and check your broker's and SEBI's latest rules on algorithmic trading before going live.

---

## Planned Features

- Multi-broker support: Zerodha, IIFL, Navia
- Strategy engine with indicators and signal generation
- Backtesting using the same strategy code as live trading
- Risk engine: position limits, daily loss limit, kill switch
- Paper trading mode
- Background workers for market data, strategies, orders and reconciliation
- REST API for auth, brokers, strategies, orders, portfolio and dashboard

---

## Tech Stack

- .NET 10 / ASP.NET Core Web API
- Central Package Management (`Directory.Packages.props`)
- xUnit for testing

---

## Project Structure

```
MuktaCapital/
├── MuktaCapital.API             # Web API (controllers, middleware, Program.cs)
├── MuktaCapital.Application     # Interfaces, DTOs, services, validators
├── MuktaCapital.Domain          # Entities, enums, value objects
├── MuktaCapital.Infrastructure  # Persistence, repositories, security, background jobs
├── MuktaCapital.Brokers         # Broker integrations (Zerodha, IIFL, Navia)
├── MuktaCapital.Engine          # Strategy, indicator, signal, backtest and risk engines
├── MuktaCapital.Worker          # Background workers (market data, strategy, orders, reconciliation)
└── MuktaCapital.Tests           # Unit and integration tests
```

### Dependency Rules

```
Domain          -> (no dependencies)
Application     -> Domain
Engine          -> Domain, Application
Infrastructure  -> Application, Domain
Brokers         -> Application, Domain
Worker          -> Application, Engine, Infrastructure, Brokers
API             -> Application, Infrastructure, Brokers
```

Key rule: **the Engine must not depend on Brokers or Infrastructure.** It only takes market data and produces signals, so the same code runs in backtests and in live trading.

### Trading Flow

```
Market Data -> Strategy Engine -> Signal -> Risk Engine -> Order -> Broker
                                                              |
                                              Reconciliation Worker
```

---

## Getting Started

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- Visual Studio 2022+ or VS Code / Rider
- A broker account with API access (for live or paper trading)

### Clone and Build

```bash
git clone https://github.com/<your-username>/MuktaCapital.git
cd MuktaCapital

dotnet restore
dotnet build
```

### Run the API

```bash
dotnet run --project MuktaCapital.API
```

### Run Tests

```bash
dotnet test
```

---

## Configuration

Do **not** commit secrets (API keys, secrets, access tokens) to Git. Use one of these instead:

- [.NET User Secrets](https://learn.microsoft.com/aspnet/core/security/app-secrets) for local development
- Environment variables for deployment

Example (local):

```bash
dotnet user-secrets init --project MuktaCapital.API
dotnet user-secrets set "Zerodha:ApiKey" "<your-api-key>" --project MuktaCapital.API
dotnet user-secrets set "Zerodha:ApiSecret" "<your-api-secret>" --project MuktaCapital.API
```

---

## Central Package Management

- `Directory.Build.props` holds common settings (target framework, nullable, implicit usings).
- `Directory.Packages.props` holds all NuGet package versions.
- In each `.csproj`, add `<PackageReference Include="..." />` **without** a version, and add the version in `Directory.Packages.props`.

---

## Roadmap

- [x] Solution structure and central package management
- [ ] Domain entities (Order, Strategy, Signal, Position)
- [ ] Database and repositories
- [ ] Authentication API
- [ ] Indicator and signal engine with unit tests
- [ ] Zerodha integration (auth, orders, market data)
- [ ] Paper trading mode
- [ ] Risk engine and kill switch
- [ ] Background workers
- [ ] Backtesting
- [ ] IIFL and Navia integrations
- [ ] Logging and alerts

---

## Contributing

This is currently a personal project. Issues and suggestions are welcome.

## License

To be decided. Add a `LICENSE` file before sharing the code publicly.
