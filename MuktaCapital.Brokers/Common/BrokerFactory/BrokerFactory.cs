using MuktaCapital.Application.Interfaces.IBrokerFactory;
using MuktaCapital.Application.Interfaces.IMarketDataService;
using MuktaCapital.Brokers.Paper.PaperMarketDataService;
using MuktaCapital.Brokers.Paper.PaperOrderService;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Brokers.Common.BrokerFactory
{
    /// <summary>
    /// Paper mode mein hamesha paper services. Live mode mein broker ke hisaab se
    /// registered real service, na mile to saaf error.
    /// </summary>
    public class BrokerFactory : IBrokerFactory
    {
        private readonly PaperOrderService _paperOrders;
        private readonly PaperMarketDataService _paperData;
        private readonly Dictionary<BrokerType, IBrokerOrderService> _orders;
        private readonly Dictionary<BrokerType, IMarketDataService> _data;

        public BrokerFactory(PaperOrderService paperOrders, PaperMarketDataService paperData,IEnumerable<IBrokerOrderService> liveOrderServices,
            IEnumerable<IMarketDataService> liveDataServices)
        {
            _paperOrders = paperOrders;
            _paperData = paperData;
            _orders = liveOrderServices.ToDictionary(s => s.Broker);
            _data = liveDataServices.ToDictionary(s => s.Broker);
        }

        public IBrokerOrderService GetOrderService(BrokerType broker, TradingMode mode)
        {
            if (mode == TradingMode.Paper) return _paperOrders;
            EnsureRealBroker(broker);

            return _orders.TryGetValue(broker, out var service)
                ? service
                : throw new NotSupportedException($"Broker '{broker}' order service is not available yet.");
        }

        public IMarketDataService GetMarketDataService(BrokerType broker, TradingMode mode)
        {
            if (mode == TradingMode.Paper) return _paperData;
            EnsureRealBroker(broker);

            return _data.TryGetValue(broker, out var service)
                ? service
                : throw new NotSupportedException($"Broker '{broker}' market data service is not available yet.");
        }

        private static void EnsureRealBroker(BrokerType broker)
        {
            if (broker == BrokerType.Paper)
                throw new ArgumentException("Live mode needs a real broker, not 'Paper'.", nameof(broker));
        }
    }
}
