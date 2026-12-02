using System;
using System.Collections.Generic;
using System.Runtime.Intrinsics.X86;
using System.Security.Cryptography;
using System.Text;

namespace MuktaCapital.Engine.Indicators
{
    /// <summary>
    /// Pure calculations, koi broker ya database nahi.
    /// Har method input ke barabar length ka array deta hai; jahan data kam ho wahan null.
    /// </summary>
    public static class IndicatorEngine
    {
        public static decimal?[] Sma(IReadOnlyList<decimal> values, int period)
        {
            ValidatePeriod(period);

            var result = new decimal?[values.Count];
            decimal sum = 0;

            for (var i = 0; i < values.Count; i++)
            {
                sum += values[i];
                if (i >= period) sum -= values[i - period];
                if (i >= period - 1) result[i] = sum / period;
            }

            return result;
        }

        /// <summary>EMA, pehli value SMA se seed hoti hai.</summary>
        public static decimal?[] Ema(IReadOnlyList<decimal> values, int period)
        {
            ValidatePeriod(period);

            var result = new decimal?[values.Count];
            if (values.Count < period) return result;

            decimal sum = 0;
            for (var i = 0; i < period; i++) sum += values[i];

            var ema = sum / period;
            result[period - 1] = ema;

            var k = 2m / (period + 1);
            for (var i = period; i < values.Count; i++)
            {
                ema = (values[i] - ema) * k + ema;
                result[i] = ema;
            }

            return result;
        }

        /// <summary>RSI (Wilder smoothing), 0 se 100.</summary>
        public static decimal?[] Rsi(IReadOnlyList<decimal> values, int period = 14)
        {
            ValidatePeriod(period);

            var result = new decimal?[values.Count];
            if (values.Count <= period) return result;

            decimal gainSum = 0, lossSum = 0;
            for (var i = 1; i <= period; i++)
            {
                var change = values[i] - values[i - 1];
                if (change > 0) gainSum += change; else lossSum -= change;
            }

            var avgGain = gainSum / period;
            var avgLoss = lossSum / period;
            result[period] = ToRsi(avgGain, avgLoss);

            for (var i = period + 1; i < values.Count; i++)
            {
                var change = values[i] - values[i - 1];
                var gain = change > 0 ? change : 0m;
                var loss = change < 0 ? -change : 0m;

                avgGain = (avgGain * (period - 1) + gain) / period;
                avgLoss = (avgLoss * (period - 1) + loss) / period;
                result[i] = ToRsi(avgGain, avgLoss);
            }

            return result;
        }

        private static decimal ToRsi(decimal avgGain, decimal avgLoss)
        {
            if (avgLoss == 0) return avgGain == 0 ? 50m : 100m;
            var rs = avgGain / avgLoss;
            return 100m - 100m / (1m + rs);
        }

        private static void ValidatePeriod(int period)
        {
            if (period <= 0)
                throw new ArgumentOutOfRangeException(nameof(period), "Period must be greater than zero.");
        }
    }

}
