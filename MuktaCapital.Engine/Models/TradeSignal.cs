using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Engine.Models
{
    public record TradeSignal(
    string StrategyName,
    string Symbol,
    SignalType Type,
    decimal Price,
    DateTime TimestampUtc,
    string Reason);
}
