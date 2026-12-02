using MuktaCapital.Domain.ValueObjects;
using MuktaCapital.Engine.Models;
using MuktaCapital.Engine.Strategies;

namespace MuktaCapital.Engine
{
    /// <summary>Strategies ka registry. Naam se strategy dhundh ke aakhri candle par signal nikalta hai.</summary>
    public class StrategyEngine
    {
        private readonly Dictionary<string, IStrategy> _strategies = new(StringComparer.OrdinalIgnoreCase);

        /// <summary>
        /// Initializes the StrategyEngine with an optional collection of trading
        /// strategies. Automatically registers all provided strategies during
        /// initialization. Creates an empty strategy registry when no strategies
        /// are supplied.
        /// </summary>
        /// <param name="strategies">An optional collection of trading strategies to register.</param>
        public StrategyEngine(IEnumerable<IStrategy>? strategies = null)
        {
            if (strategies is null) return;
            foreach (var strategy in strategies) Register(strategy);
        }
        /// <summary>
        /// Registers the specified trading strategy in the strategy registry
        /// using its name as the unique key. Replaces an existing strategy
        /// if another strategy with the same name is already registered.
        /// Strategy name matching is case-insensitive.
        /// </summary>
        /// <param name="strategy">The trading strategy to register.</param>
        public void Register(IStrategy strategy) => _strategies[strategy.Name] = strategy;

        /// <summary>
        /// Retrieves a registered trading strategy using its name.
        /// Performs a case-insensitive lookup in the strategy registry
        /// and throws a KeyNotFoundException if the strategy is not found.
        /// </summary>
        /// <param name="strategyName">The name of the strategy to retrieve.</param>
        /// <returns>The registered trading strategy matching the specified name.</returns>
        /// <exception cref="KeyNotFoundException">Thrown when the requested strategy is not registered.</exception>
        public IStrategy Get(string strategyName) =>
            _strategies.TryGetValue(strategyName, out var strategy)
                ? strategy
                : throw new KeyNotFoundException($"Strategy '{strategyName}' is not registered.");

        /// <summary>
        /// Evaluates the specified trading strategy using historical candle data
        /// and generates a TradeSignal based on the latest candle.
        /// Checks the minimum candle requirement before generating signals
        /// and returns null when insufficient historical data is available.
        /// Includes strategy details, symbol, signal type, closing price,
        /// timestamp, and signal description in the resulting TradeSignal.
        /// </summary>
        /// <param name="strategyName">The name of the registered trading strategy to evaluate.</param>
        /// <param name="symbol">The trading symbol associated with the evaluation.</param>
        /// <param name="candles">The historical candle data used for strategy evaluation.</param>
        /// <returns>A TradeSignal representing the latest candle's signal, or null if insufficient data is available.</returns>
        public TradeSignal? Evaluate(string strategyName, string symbol, IReadOnlyList<Candle> candles)
        {
            var strategy = Get(strategyName);
            if (candles.Count < strategy.MinimumCandles) 
                return null;

            var signals = strategy.GenerateSignals(candles);
            var type = signals[^1];
            var last = candles[^1];

            return new TradeSignal(
                strategy.Name, symbol, type, last.Close, last.TimestampUtc,
                $"{strategy.Name} produced {type} on candle {last.TimestampUtc:O}");
        }
    }

}
