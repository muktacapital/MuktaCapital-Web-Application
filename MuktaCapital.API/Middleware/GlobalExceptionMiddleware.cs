using Microsoft.AspNetCore.Mvc;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Domain.Entities;
using System.Security.Claims;
using System.Text;

namespace MuktaCapital.API.Middleware
{
    public class GlobalExceptionMiddleware( RequestDelegate next, IServiceScopeFactory scopeFactory, ILogger<GlobalExceptionMiddleware> logger, IHostEnvironment env)
    {
        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await next(context);
            }
            catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
            {
                // Client ne khud request cancel ki, ye error nahi hai
                context.Response.StatusCode = 499;
            }
            catch (Exception ex)
            {
                var statusCode = MapStatusCode(ex);
                var errorId = await SaveAsync(context, ex, statusCode);

                // Response shuru ho chuka ho to naya JSON nahi likh sakte
                if (context.Response.HasStarted)
                    throw;

                context.Response.Clear();
                context.Response.StatusCode = statusCode;

                var problem = new ProblemDetails
                {
                    Status = statusCode,
                    Title = statusCode >= 500 ? "Something went wrong" : "Request failed",
                    Detail = env.IsDevelopment() || statusCode < 500 ? ex.Message : "Please try again later."
                };
                problem.Extensions["errorId"] = errorId;
                problem.Extensions["traceId"] = GetCorrelationId(context);

                await context.Response.WriteAsJsonAsync(problem);
            }
        }

        private async Task<Guid?> SaveAsync(HttpContext context, Exception ex, int statusCode)
        {
            try
            {
                var log = new tblExceptionLog
                {
                    CorrelationId = Truncate(GetCorrelationId(context), 100),
                    ExceptionType = Truncate(ex.GetType().FullName ?? ex.GetType().Name, 300)!,
                    Message = Truncate(ex.Message, 4000)!,
                    StackTrace = ex.StackTrace,
                    InnerExceptions = BuildInnerChain(ex),
                    Source = Truncate(ex.Source, 300),
                    HttpMethod = Truncate(context.Request.Method, 10),
                    RequestPath = Truncate(context.Request.Path.Value, 500),
                    QueryString = Truncate(context.Request.QueryString.Value, 2000),
                    StatusCode = statusCode,
                    UserId = context.User.FindFirstValue(ClaimTypes.NameIdentifier),
                    IpAddress = Truncate(context.Connection.RemoteIpAddress?.ToString(), 64),
                    UserAgent = Truncate(context.Request.Headers.UserAgent.ToString(), 500),

                    MachineName = Truncate(Environment.MachineName, 100),
                    Environment = Truncate(env.EnvironmentName, 50)
                };

                // Naya scope: request wala DbContext kharab ho sakta hai
                using var scope = scopeFactory.CreateScope();
                var service = scope.ServiceProvider.GetRequiredService<IExceptionLogService>();
                await service.LogAsync(log, CancellationToken.None);

                return log.Id;
            }
            catch (Exception logEx)
            {
                // DB down ho to bhi app crash na ho, file/console log mein jaye
                logger.LogError(logEx, "Failed to save exception to tblExceptionHandling");
                logger.LogError(ex, "Original unhandled exception");
                return null;
            }
        }

        private static int MapStatusCode(Exception ex) => ex switch
        {
            UnauthorizedAccessException => StatusCodes.Status401Unauthorized,
            KeyNotFoundException => StatusCodes.Status404NotFound,
            ArgumentException => StatusCodes.Status400BadRequest,
            InvalidOperationException => StatusCodes.Status400BadRequest,
            _ => StatusCodes.Status500InternalServerError
        };

        private static string GetCorrelationId(HttpContext context) =>
            context.Response.Headers["X-Correlation-Id"].FirstOrDefault()
            ?? context.Request.Headers["X-Correlation-Id"].FirstOrDefault()
            ?? context.TraceIdentifier;

        private static string? BuildInnerChain(Exception ex)
        {
            if (ex.InnerException is null) return null;

            var sb = new StringBuilder();
            var inner = ex.InnerException;
            var level = 1;

            while (inner is not null && level <= 10)
            {
                sb.AppendLine($"--- Inner #{level}: {inner.GetType().FullName} ---");
                sb.AppendLine(inner.Message);
                sb.AppendLine(inner.StackTrace);
                inner = inner.InnerException;
                level++;
            }

            return sb.ToString();
        }

        private static string? Truncate(string? value, int max) =>
            value is null || value.Length <= max ? value : value[..max];
    }

    public static class GlobalExceptionMiddlewareExtensions
    {
        public static IApplicationBuilder UseGlobalExceptionHandling(this IApplicationBuilder app) =>
            app.UseMiddleware<GlobalExceptionMiddleware>();
    }
}
