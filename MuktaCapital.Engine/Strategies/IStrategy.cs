using MuktaCapital.Domain.ValueObjects;
using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine.Strategies
{

    public interface IStrategy
    {
        string Name { get; }

        /// <summary>Is se kam candles hon to strategy signal nahi deti.</summary>
        int MinimumCandles { get; }

        /// <summary>
        /// Har candle ke liye ek signal, candles ke barabar length ka array.
        /// Backtest poora array use karta hai, live trading sirf aakhri element.
        /// </summary>
        SignalType[] GenerateSignals(IReadOnlyList<Candle> candles);
    }
}
