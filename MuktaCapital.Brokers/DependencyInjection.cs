using Microsoft.Extensions.DependencyInjection;
using MuktaCapital.Application.Interfaces.IBrokerFactory;
using MuktaCapital.Brokers.Common.BrokerFactory;
using MuktaCapital.Brokers.Paper.PaperMarketDataService;
using MuktaCapital.Brokers.Paper.PaperOrderService;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Brokers
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddBrokers(this IServiceCollection services)
        {
            // Paper services memory mein state rakhte hain, isliye Singleton
            services.AddSingleton<PaperOrderService>();
            services.AddSingleton<PaperMarketDataService>();
            // Factory Scoped: live services Scoped honge to Singleton factory unhe pakad nahi sakti
            services.AddScoped<IBrokerFactory, BrokerFactory>();

            // Zerodha banne par:
            // services.AddScoped<IBrokerAuthService, ZerodhaAuthService>();
            // services.AddScoped<IBrokerOrderService, ZerodhaOrderService>();

            return services;
        }
    }
}
