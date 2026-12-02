using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace MuktaCapital.API.Middleware
{
    /// <summary>
    ///   Author: Raviraj Bhosale Date: 2026-11-15
    /// Provides extension methods for configuring JWT authentication
    /// and authorization services in the ASP.NET Core application.
    /// </summary>
    public static class JwtAuthenticationExtensions
    {

        /// <summary>
        /// Configures JWT Bearer authentication and authorization
        /// for the application.
        /// Reads JWT configuration values such as signing key,
        /// issuer, and audience from application settings.
        /// Configures token validation parameters including issuer,
        /// audience, token lifetime, signing key, and clock skew.
        /// </summary>
        /// <param name="services">The service collection used to register authentication and authorization services.</param>
        /// <param name="configuration">The application configuration containing JWT settings.</param>
        /// <returns>The updated service collection for chaining service registrations.</returns>

        public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration configuration)
        {
            var key = configuration["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key is missing.");

            services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
            {
                    options.TokenValidationParameters = new TokenValidationParameters
                    {
                        ValidateIssuer = true,
                        ValidateAudience = true,
                        ValidateLifetime = true,
                        ValidateIssuerSigningKey = true,
                        ValidIssuer = configuration["Jwt:Issuer"],
                        ValidAudience = configuration["Jwt:Audience"],
                        IssuerSigningKey = new SymmetricSecurityKey(Convert.FromBase64String(key)),
                        ClockSkew = TimeSpan.FromMinutes(1)
                    };
                });

            services.AddAuthorization();

            return services;
        }
    }
}
