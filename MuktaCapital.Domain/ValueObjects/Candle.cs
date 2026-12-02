using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Domain.ValueObjects
{
    /// <summary>Ek OHLCV candle. Engine aur Brokers dono isi ko use karte hain.</summary>
    public readonly record struct Candle(
        DateTime TimestampUtc,
        decimal Open,
        decimal High,
        decimal Low,
        decimal Close,
        long Volume);
}
