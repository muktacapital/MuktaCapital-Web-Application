using Microsoft.AspNetCore.Mvc;
using MuktaCapital.Application.Interfaces;
using MuktaCapital.Domain.Entities;
using System.Security.Claims;
using System.Text;

namespace MuktaCapital.API.Middleware
{
    /// <summary> Author: Raviraj Bhosale Date: 2026-12-01 
    /// </summary>

    public class GlobalExceptionMiddleware( RequestDelegate next, IServiceScopeFactory scopeFactory, ILogger<GlobalExceptionMiddleware> logger, IHostEnvironment env)
    {
        /// <summary>
        /// Handles exceptions occurring during HTTP request processing.
        /// Handles client-request cancellation separately and maps
        /// unhandled exceptions to appropriate HTTP status codes.
        /// Saves exception details and returns a ProblemDetails response
        /// containing the error ID and correlation ID.
        /// </summary>
        /// <param name="context">The current HTTP context.</param>
        /// <returns>A task representing the asynchronous middleware operation.</returns>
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

        /// <summary>
        /// Saves exception details and request information to the
        /// exception log database using a separate dependency injection scope.
        /// If logging fails, writes the exception details to the application
        /// logger without interrupting the request pipeline.
        /// </summary>
        /// <param name="context">The current HTTP context containing request and user information.</param>
        /// <param name="ex">The exception to be logged.</param>
        /// <param name="statusCode">The HTTP status code associated with the exception.</param>
        /// <returns>The exception log ID if saved successfully; otherwise, null.</returns>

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

        /// <summary>
        /// Maps an exception type to the appropriate HTTP status code.
        /// Returns 401 for unauthorized access, 404 for missing resources,
        /// 400 for invalid arguments or operations, and 500 for unexpected errors.
        /// </summary>
        /// <param name="ex">The exception whose status code is to be determined.</param>
        /// <returns>The HTTP status code corresponding to the exception.</returns>

        private static int MapStatusCode(Exception ex) => ex switch
        {
            UnauthorizedAccessException => StatusCodes.Status401Unauthorized,
            KeyNotFoundException => StatusCodes.Status404NotFound,
            ArgumentException => StatusCodes.Status400BadRequest,
            InvalidOperationException => StatusCodes.Status400BadRequest,
            _ => StatusCodes.Status500InternalServerError
        };

        /// <summary>
        /// Retrieves the correlation ID from the response header,
        /// request header, or HTTP trace identifier.
        /// Used to track and correlate requests with their exception logs.
        /// </summary>
        /// <param name="context">The current HTTP context.</param>
        /// <returns>The correlation ID associated with the request.</returns>

        private static string GetCorrelationId(HttpContext context) =>
            context.Response.Headers["X-Correlation-Id"].FirstOrDefault()
            ?? context.Request.Headers["X-Correlation-Id"].FirstOrDefault()
            ?? context.TraceIdentifier;


        /// <summary>
        /// Builds a detailed string containing the inner exception chain,
        /// including exception type, message, and stack trace.
        /// Traverses up to ten inner exceptions.
        /// </summary>
        /// <param name="ex">The original exception.</param>
        /// <returns>The formatted inner exception details, or null if no inner exception exists.</returns>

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

        /// <summary>
        /// Truncates a string to the specified maximum length.
        /// Returns the original value if it is null or already within the limit.
        /// </summary>
        /// <param name="value">The string value to truncate.</param>
        /// <param name="max">The maximum allowed string length.</param>
        /// <returns>The truncated string or the original value.</returns>

        private static string? Truncate(string? value, int max) =>
            value is null || value.Length <= max ? value : value[..max];
    }

    /// <summary>
    /// Registers the global exception handling middleware
    /// in the ASP.NET Core request pipeline.
    /// </summary>
    /// <param name="app">The application builder used to configure the request pipeline.</param>
    /// <returns>The application builder for chaining middleware registrations.</returns>

    public static class GlobalExceptionMiddlewareExtensions
    {
        public static IApplicationBuilder UseGlobalExceptionHandling(this IApplicationBuilder app) =>
            app.UseMiddleware<GlobalExceptionMiddleware>();
    }
}
