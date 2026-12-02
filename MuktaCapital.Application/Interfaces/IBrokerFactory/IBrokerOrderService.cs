using MuktaCapital.Application.DTOs.BrokerDtos;
using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Application.Interfaces.IBrokerFactory
{
    public interface IBrokerOrderService
    {
        BrokerType Broker { get; }
        Task<BrokerOrderResult> PlaceOrderAsync(BrokerOrderRequest request, CancellationToken ct = default);
        Task<BrokerOrderResult> GetOrderStatusAsync(string brokerOrderId, CancellationToken ct = default);
        Task<bool> CancelOrderAsync(string brokerOrderId, CancellationToken ct = default);
        Task<IReadOnlyList<BrokerPosition>> GetPositionsAsync(CancellationToken ct = default);
    }
}
