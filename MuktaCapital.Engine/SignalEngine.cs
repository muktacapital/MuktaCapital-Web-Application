using MuktaCapital.Domain.ValueObjects;
using MuktaCapital.Engine.Models;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine
{
    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-12-02
    /// Sirf kaam ke signals aage deta hai: Hold nahi, aur ek hi candle ka signal dobara nahi.
    /// Worker same candle ko baar baar check kare tab bhi double order nahi banega.
    /// </summary>
    public class SignalEngine
    {
        private readonly StrategyEngine _strategyEngine;
        private readonly Dictionary<(string Strategy, string Symbol), DateTime> _lastEmittedCandle = new();
        private readonly object _lock = new();

        /// <summary>
        /// Initializes the SignalEngine with the specified StrategyEngine instance
        /// used to evaluate trading strategies and generate trade signals.
        /// </summary>
        /// <param name="strategyEngine">The strategy engine responsible for evaluating trading strategies.</param>
        public SignalEngine(StrategyEngine strategyEngine) => _strategyEngine = strategyEngine;

        /// <summary>
        /// Evaluates the specified trading strategy and processes the resulting
        /// trade signal. Filters out null and Hold signals and prevents duplicate
        /// or outdated signals from being emitted for the same strategy and symbol.
        /// Uses thread synchronization to ensure safe signal processing across
        /// concurrent workers.
        /// </summary>
        /// <param name="strategyName">The name of the trading strategy to evaluate.</param>
        /// <param name="symbol">The trading symbol for which the signal is generated.</param>
        /// <param name="candles">The historical candle data used for strategy evaluation.</param>
        /// <returns>A TradeSignal if a new valid Buy or Sell signal is generated; otherwise, null.</returns>
        public TradeSignal? Process(string strategyName, string symbol, IReadOnlyList<Candle> candles)
        {
            var signal = _strategyEngine.Evaluate(strategyName, symbol, candles);
            if (signal is null || signal.Type == SignalType.Hold) return null;

            var key = (signal.StrategyName, symbol.ToUpperInvariant());

            lock (_lock)
            {
                if (_lastEmittedCandle.TryGetValue(key, out var lastCandle) && signal.TimestampUtc <= lastCandle)
                    return null;

                _lastEmittedCandle[key] = signal.TimestampUtc;
            }

            return signal;
        }
        /// <summary>
        /// Clears all previously recorded signal timestamps for every strategy
        /// and symbol combination. Allows previously processed candle timestamps
        /// to be evaluated and emitted again after resetting the signal engine.
        /// Uses thread synchronization to ensure thread-safe access.
        /// </summary>
        public void Reset()
        {
            lock (_lock) _lastEmittedCandle.Clear();
        }
    }

}
