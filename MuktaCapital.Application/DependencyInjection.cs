using Microsoft.Extensions.DependencyInjection;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Application.Services;
using MuktaCapital.Application.Services.AuthService;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddApplication(this IServiceCollection services)
        {
            services.AddScoped<IAuthService, AuthService>();
            services.AddScoped<IExceptionLogService, ExceptionLogService>();
            services.AddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
            // Jab services banao, yahan register karo:
            // services.AddScoped<IOrderService, OrderService>();
            // services.AddScoped<IStrategyService, StrategyService>();

            return services;
        }
    }
}
