using MuktaCapital.Domain.ValueObjects;
using MuktaCapital.Engine.Models;
using MuktaCapital.Engine.Strategies;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Engine
{
    /// <summary>Strategies ka registry. Naam se strategy dhundh ke aakhri candle par signal nikalta hai.</summary>
    public class StrategyEngine
    {
        private readonly Dictionary<string, IStrategy> _strategies = new(StringComparer.OrdinalIgnoreCase);

        public StrategyEngine(IEnumerable<IStrategy>? strategies = null)
        {
            if (strategies is null) return;
            foreach (var strategy in strategies) Register(strategy);
        }

        public void Register(IStrategy strategy) => _strategies[strategy.Name] = strategy;

        public IStrategy Get(string strategyName) =>
            _strategies.TryGetValue(strategyName, out var strategy)
                ? strategy
                : throw new KeyNotFoundException($"Strategy '{strategyName}' is not registered.");

        /// <summary>Candles kam hon to null.</summary>
        public TradeSignal? Evaluate(string strategyName, string symbol, IReadOnlyList<Candle> candles)
        {
            var strategy = Get(strategyName);
            if (candles.Count < strategy.MinimumCandles) return null;

            var signals = strategy.GenerateSignals(candles);
            var type = signals[^1];
            var last = candles[^1];

            return new TradeSignal(
                strategy.Name, symbol, type, last.Close, last.TimestampUtc,
                $"{strategy.Name} produced {type} on candle {last.TimestampUtc:O}");
        }
    }

}
