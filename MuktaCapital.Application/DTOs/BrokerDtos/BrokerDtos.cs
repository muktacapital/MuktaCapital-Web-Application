using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Application.DTOs.BrokerDtos
{
    // string ClientOrderId unique id, retry par double order rokne ke liye
    // Limit ke liye limit price; Paper mode mein Market ke liye reference price
    public record BrokerOrderRequest(string ClientOrderId,string Symbol, string Exchange, OrderSide Side, OrderType Type, int Quantity,decimal? Price);   

    public record BrokerOrderResult( bool Accepted, string? BrokerOrderId, OrderStatus Status, int FilledQuantity, decimal? AveragePrice, string? RejectReason)
    {
        public static BrokerOrderResult Rejected(string reason) =>new(false, null, OrderStatus.Rejected, 0, null, reason);
    }
    public record BrokerPosition(string Symbol, int Quantity, decimal AveragePrice);

}
