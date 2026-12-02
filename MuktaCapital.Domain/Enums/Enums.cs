using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Domain.Enums
{
    public class Enums
    {
        public enum OrderSide { Buy = 1, Sell = 2 }
        public enum OrderType { Market = 1, Limit = 2, StopLoss = 3 }
        public enum OrderStatus { Created = 1, Submitted = 2, PartiallyFilled = 3, Filled = 4, Cancelled = 5, Rejected = 6 }
        public enum TradingMode { Paper = 1, Live = 2 }
        // Paper = 0 sirf paper-trading broker ki pehchaan ke liye hai (real broker nahi)
        public enum BrokerType { Paper = 0, Zerodha = 1, IIFL = 2, Navia = 3 }
        public enum SignalType { Hold = 0, Buy = 1, Sell = 2 }
    }
}
