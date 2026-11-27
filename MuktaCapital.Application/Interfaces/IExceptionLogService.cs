using MuktaCapital.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application.Interfaces
{
    public interface IExceptionLogService
    {
        Task LogAsync(tblExceptionLog log, CancellationToken ct = default);
    }
}
