using MuktaCapital.Domain.ValueObjects;
using MuktaCapital.Engine.Indicators;
using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine.Strategies
{
    //strategies ka registry
    /// <summary>Fast EMA, slow EMA ko upar se cross kare to Buy; neeche se cross kare to Sell.</summary>
    public class EmaCrossoverStrategy : IStrategy
    {
        private readonly int _fastPeriod;
        private readonly int _slowPeriod;

        public EmaCrossoverStrategy(int fastPeriod = 9, int slowPeriod = 21)
        {
            if (fastPeriod <= 0 || slowPeriod <= 0)
                throw new ArgumentOutOfRangeException(nameof(fastPeriod), "Periods must be greater than zero.");
            if (fastPeriod >= slowPeriod)
                throw new ArgumentException("Fast period must be smaller than slow period.", nameof(fastPeriod));

            _fastPeriod = fastPeriod;
            _slowPeriod = slowPeriod;
        }

        public string Name => $"EMA_CROSSOVER_{_fastPeriod}_{_slowPeriod}";

        public int MinimumCandles => _slowPeriod + 1;

        public SignalType[] GenerateSignals(IReadOnlyList<Candle> candles)
        {
            var signals = new SignalType[candles.Count]; // default = Hold
            if (candles.Count < MinimumCandles) return signals;

            var closes = new decimal[candles.Count];
            for (var i = 0; i < candles.Count; i++) closes[i] = candles[i].Close;

            var fast = IndicatorEngine.Ema(closes, _fastPeriod);
            var slow = IndicatorEngine.Ema(closes, _slowPeriod);

            for (var i = 1; i < candles.Count; i++)
            {
                if (fast[i] is not decimal fastNow || slow[i] is not decimal slowNow ||
                    fast[i - 1] is not decimal fastPrev || slow[i - 1] is not decimal slowPrev)
                    continue;

                if (fastPrev <= slowPrev && fastNow > slowNow)
                    signals[i] = SignalType.Buy;
                else if (fastPrev >= slowPrev && fastNow < slowNow)
                    signals[i] = SignalType.Sell;
            }

            return signals;
        }
    }

}
