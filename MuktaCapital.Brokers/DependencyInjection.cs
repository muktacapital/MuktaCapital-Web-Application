using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Brokers
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddBrokers(this IServiceCollection services)
        {
            // Zerodha banne par:
            // services.AddScoped<IBrokerAuthService, ZerodhaAuthService>();
            // services.AddScoped<IBrokerOrderService, ZerodhaOrderService>();

            return services;
        }
    }
}
