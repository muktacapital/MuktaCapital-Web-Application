using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddApplication(this IServiceCollection services)
        {
            // Jab services banao, yahan register karo:
            // services.AddScoped<IOrderService, OrderService>();
            // services.AddScoped<IStrategyService, StrategyService>();

            return services;
        }
    }
}
