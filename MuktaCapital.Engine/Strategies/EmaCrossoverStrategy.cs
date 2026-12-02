using MuktaCapital.Domain.Constants;
using MuktaCapital.Domain.ValueObjects;
using MuktaCapital.Engine.Indicators;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine.Strategies
{
    //strategies ka registry
    /// <summary>Fast EMA, slow EMA ko upar se cross kare to Buy; neeche se cross kare to Sell.</summary>
    public class EmaCrossoverStrategy : IStrategy
    {
        private readonly int _fastPeriod;
        private readonly int _slowPeriod;
        /// <summary>
        /// Initializes the EMA Crossover strategy with the specified fast and slow
        /// EMA periods. Uses default periods when no values are provided and validates
        /// that both periods are greater than zero and the fast period is smaller
        /// than the slow period.
        /// </summary>
        public EmaCrossoverStrategy(int fastPeriod = StrategyMessages.DefaultFastEmaPeriod,int slowPeriod = StrategyMessages.DefaultSlowEmaPeriod)
        {
            if (fastPeriod <= 0 || slowPeriod <= 0)
                throw new ArgumentOutOfRangeException(nameof(fastPeriod), StrategyMessages.PeriodsMustBeGreaterThanZero);
            if (fastPeriod >= slowPeriod)
                throw new ArgumentException(StrategyMessages.FastPeriodMustBeSmaller, nameof(fastPeriod));
            _fastPeriod = fastPeriod;
            _slowPeriod = slowPeriod;
        }
        /// <summary>
        /// Gets the strategy name containing the configured fast and slow EMA periods
        /// to uniquely identify the EMA Crossover strategy configuration.
        /// </summary>
        public string Name => $"{StrategyMessages.EmaCrossoverNamePrefix}_{_fastPeriod}_{_slowPeriod}";

        /// <summary>
        /// Gets the minimum number of historical candles required to generate
        /// valid EMA crossover signals. The minimum requirement is calculated
        /// as one greater than the configured slow EMA period.
        /// </summary>
        public int MinimumCandles => _slowPeriod + 1;

        /// <summary>
        /// Generates trading signals by analyzing fast and slow EMA crossovers
        /// calculated from historical candle closing prices. Generates a Buy signal
        /// when the fast EMA crosses above the slow EMA and a Sell signal when it
        /// crosses below. Returns Hold signals when insufficient historical data
        /// is available or no crossover condition is detected.
        /// </summary>
        /// <param name="candles">The historical candle data used to calculate EMA values and generate trading signals.</param>
        /// <returns>An array of trading signals corresponding to each input candle.</returns>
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
