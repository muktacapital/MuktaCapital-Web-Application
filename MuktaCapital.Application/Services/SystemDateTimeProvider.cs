using MuktaCapital.Application.Common;
using MuktaCapital.Application.Interfaces;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application.Services
{
    public class SystemDateTimeProvider : IDateTimeProvider
    {
        public DateTime UtcNow => DateTime.UtcNow;
        public DateTime IstNow => DateTime.UtcNow.ToIst();
    }
}
