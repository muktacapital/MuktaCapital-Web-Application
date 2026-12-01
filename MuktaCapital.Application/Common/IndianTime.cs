using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application.Common
{
    public static class IndianTime
    {
        // India mein DST nahi hota, to fixed +05:30 safe hai (Windows aur Linux dono par chalta hai)
        public static readonly TimeSpan Offset = new(5, 30, 0);

        public static DateTime Now => DateTime.UtcNow.ToIst();
        public static DateTimeOffset NowOffset => DateTime.UtcNow.ToIstOffset();

        // UTC -> IST (DateTime)
        public static DateTime ToIst(this DateTime utc) =>
            DateTime.SpecifyKind(AsUtc(utc) + Offset, DateTimeKind.Unspecified);

        public static DateTime? ToIst(this DateTime? utc) => utc?.ToIst();

        // UTC -> IST (DateTimeOffset): API response ke liye best, "+05:30" saath jaata hai
        public static DateTimeOffset ToIstOffset(this DateTime utc) =>
            new DateTimeOffset(AsUtc(utc)).ToOffset(Offset);

        public static DateTimeOffset? ToIstOffset(this DateTime? utc) => utc?.ToIstOffset();

        // IST -> UTC (user se IST time aaye to DB mein daalne se pehle)
        public static DateTime ToUtc(DateTime ist) =>
            DateTime.SpecifyKind(ist - Offset, DateTimeKind.Utc);

        // SQL Server se aaya DateTime ka Kind "Unspecified" hota hai, usse UTC maanna hai
        private static DateTime AsUtc(DateTime value) =>
            value.Kind == DateTimeKind.Local
                ? value.ToUniversalTime()
                : DateTime.SpecifyKind(value, DateTimeKind.Utc);
    }
}
