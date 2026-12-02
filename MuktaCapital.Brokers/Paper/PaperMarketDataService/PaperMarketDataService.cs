using MuktaCapital.Application.Interfaces.IMarketDataService;
using MuktaCapital.Domain.ValueObjects;
using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Brokers.Paper.PaperMarketDataService
{
    /// <summary>
    /// Memory mein candles rakhta hai. Testing aur worker ko chalane ke liye:
    /// pehle SetCandles/AddCandle se data daalo, phir normal market data service ki tarah padho.
    /// Interval yahan ignore hota hai, jo candles daale wahi milte hain.
    /// </summary>
    public class PaperMarketDataService : IMarketDataService
    {
        private readonly object _lock = new();
        private readonly Dictionary<string, List<Candle>> _candles = new(StringComparer.OrdinalIgnoreCase);

        public BrokerType Broker => BrokerType.Paper;

        public void SetCandles(string symbol, IEnumerable<Candle> candles)
        {
            lock (_lock) _candles[symbol] = candles.OrderBy(c => c.TimestampUtc).ToList();
        }

        public void AddCandle(string symbol, Candle candle)
        {
            lock (_lock)
            {
                if (!_candles.TryGetValue(symbol, out var list))
                    _candles[symbol] = list = new List<Candle>();

                list.Add(candle);
            }
        }

        public Task<decimal> GetLastPriceAsync(string symbol, CancellationToken ct = default)
        {
            lock (_lock)
            {
                if (_candles.TryGetValue(symbol, out var list) && list.Count > 0)
                    return Task.FromResult(list[^1].Close);
            }

            throw new InvalidOperationException($"No paper market data available for '{symbol}'.");
        }

        public Task<IReadOnlyList<Candle>> GetCandlesAsync(
            string symbol, TimeSpan interval, DateTime fromUtc, DateTime toUtc, CancellationToken ct = default)
        {
            lock (_lock)
            {
                IReadOnlyList<Candle> result = _candles.TryGetValue(symbol, out var list)
                    ? list.Where(c => c.TimestampUtc >= fromUtc && c.TimestampUtc <= toUtc).ToList()
                    : new List<Candle>();

                return Task.FromResult(result);
            }
        }
    }
}
