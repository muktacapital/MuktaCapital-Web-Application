using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Application.Interfaces.EncryptionService;
using MuktaCapital.Application.Interfaces.IUnitOfWork;
using MuktaCapital.Application.Interfaces.PasswordHasher;
using MuktaCapital.Infrastructure.Persistence;
using MuktaCapital.Infrastructure.Repositories;
using MuktaCapital.Infrastructure.Repositories.UnitOfWork;
using MuktaCapital.Infrastructure.Security;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructure(
            this IServiceCollection services, IConfiguration configuration)
        {
            var connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

            services.AddDbContext<MuktaCapitalAppDbContext>(options =>
                options.UseSqlServer(connectionString, sql =>
                    sql.MigrationsAssembly(typeof(MuktaCapitalAppDbContext).Assembly.FullName)));

            // Repositories aane par:
            services.AddSingleton<IPasswordHasher, PasswordHasher>();
            services.AddSingleton<IEncryptionService, AesEncryptionService>();
            services.AddSingleton<IJwtTokenService, JwtTokenService>();
            services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
            services.AddScoped<IUnitOfWork, UnitOfWork>();
            // services.AddScoped<IOrderRepository, OrderRepository>();
            // services.AddScoped<IUnitOfWork, UnitOfWork>();

            return services;
        }
    }
}
