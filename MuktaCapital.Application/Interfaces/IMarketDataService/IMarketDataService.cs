using MuktaCapital.Domain.ValueObjects;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Application.Interfaces.IMarketDataService
{
    public interface IMarketDataService
    {
        BrokerType Broker { get; }
        Task<decimal> GetLastPriceAsync(string symbol, CancellationToken ct = default);

        Task<IReadOnlyList<Candle>> GetCandlesAsync( string symbol, TimeSpan interval, DateTime fromUtc, DateTime toUtc, CancellationToken ct = default);
    }
}
