using MuktaCapital.Application.Interfaces.IMarketDataService;
using MuktaCapital.Domain.ValueObjects;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Brokers.Zerodha.ZerodhaMarketDataService
{
    /// <summary>Skeleton, ZerodhaOrderService ki tarah abhi register nahi hai.</summary>
    public class ZerodhaMarketDataService : IMarketDataService
    {
        private const string NotReady = "Zerodha integration is not implemented yet.";

        public BrokerType Broker => BrokerType.Zerodha;

        public Task<decimal> GetLastPriceAsync(string symbol, CancellationToken ct = default) =>
            throw new NotImplementedException(NotReady);

        public Task<IReadOnlyList<Candle>> GetCandlesAsync(
            string symbol, TimeSpan interval, DateTime fromUtc, DateTime toUtc, CancellationToken ct = default) =>
            throw new NotImplementedException(NotReady);
    }
}
