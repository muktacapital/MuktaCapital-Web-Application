using MuktaCapital.Domain.ValueObjects;
using MuktaCapital.Engine.Models;
using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine
{
    /// <summary>
    /// Sirf kaam ke signals aage deta hai: Hold nahi, aur ek hi candle ka signal dobara nahi.
    /// Worker same candle ko baar baar check kare tab bhi double order nahi banega.
    /// </summary>
    public class SignalEngine
    {
        private readonly StrategyEngine _strategyEngine;
        private readonly Dictionary<(string Strategy, string Symbol), DateTime> _lastEmittedCandle = new();
        private readonly object _lock = new();

        public SignalEngine(StrategyEngine strategyEngine) => _strategyEngine = strategyEngine;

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

        public void Reset()
        {
            lock (_lock) _lastEmittedCandle.Clear();
        }
    }

}
