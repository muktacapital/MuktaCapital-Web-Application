using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Domain.Entities
{
    public class tblExceptionLog
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
        public string? CorrelationId { get; set; }
        public string ExceptionType { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string? StackTrace { get; set; }
        public string? InnerExceptions { get; set; }
        public string? Source { get; set; }
        public string? HttpMethod { get; set; }
        public string? RequestPath { get; set; }
        public string? QueryString { get; set; }
        public int StatusCode { get; set; }
        public string? UserId { get; set; }
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }

        public string? MachineName { get; set; }
        public string? Environment { get; set; }
    }
}
