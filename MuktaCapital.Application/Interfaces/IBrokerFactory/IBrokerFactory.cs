using System;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Application.Interfaces.IBrokerFactory
{
    public interface IBrokerFactory
    {
        IBrokerOrderService GetOrderService(BrokerType broker, TradingMode mode);
        MuktaCapital.Application.Interfaces.IMarketDataService.IMarketDataService GetMarketDataService(BrokerType broker, TradingMode mode);
    }
}
