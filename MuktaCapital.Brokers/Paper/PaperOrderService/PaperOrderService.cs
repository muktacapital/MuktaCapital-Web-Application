using MuktaCapital.Application.DTOs.BrokerDtos;
using MuktaCapital.Application.Interfaces.IBrokerFactory;
using System;
using System.Collections.Generic;
using System.Text;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Brokers.Paper.PaperOrderService
{
    /// <summary>
    /// Paper trading: bina asli paise ke fake fill. Data sirf memory mein rehta hai,
    /// isliye Singleton register karo. App restart par positions saaf ho jati hain.
    /// Sirf Market aur Limit orders; dono turant fill hote hain.
    /// </summary>
    public class PaperOrderService : IBrokerOrderService
    {
        private readonly object _lock = new();
        private readonly Dictionary<string, BrokerOrderResult> _ordersByClientId = new();
        private readonly Dictionary<string, BrokerOrderResult> _ordersByBrokerId = new();
        private readonly Dictionary<string, (int Quantity, decimal AveragePrice)> _positions =
            new(StringComparer.OrdinalIgnoreCase);
        private long _orderCounter;

        public BrokerType Broker => BrokerType.Paper;

        /// <summary>Market order par slippage (basis points). 10 = 0.10%.</summary>
        public decimal SlippageBps { get; set; }

        public Task<BrokerOrderResult> PlaceOrderAsync(BrokerOrderRequest request, CancellationToken ct = default)
        {
            lock (_lock)
            {
                // Same ClientOrderId dobara aaye to naya order nahi, purana result wapas (idempotency)
                if (_ordersByClientId.TryGetValue(request.ClientOrderId, out var existing))
                    return Task.FromResult(existing);

                var result = Execute(request);
                _ordersByClientId[request.ClientOrderId] = result;

                if (result.BrokerOrderId is not null)
                    _ordersByBrokerId[result.BrokerOrderId] = result;

                return Task.FromResult(result);
            }
        }

        public Task<BrokerOrderResult> GetOrderStatusAsync(string brokerOrderId, CancellationToken ct = default)
        {
            lock (_lock)
            {
                return _ordersByBrokerId.TryGetValue(brokerOrderId, out var result)
                    ? Task.FromResult(result)
                    : throw new KeyNotFoundException($"Paper order '{brokerOrderId}' was not found.");
            }
        }

        // Paper orders turant fill ho jate hain, isliye cancel karne ko kuch bachta nahi
        public Task<bool> CancelOrderAsync(string brokerOrderId, CancellationToken ct = default) =>
            Task.FromResult(false);

        public Task<IReadOnlyList<BrokerPosition>> GetPositionsAsync(CancellationToken ct = default)
        {
            lock (_lock)
            {
                IReadOnlyList<BrokerPosition> positions = _positions
                    .Select(p => new BrokerPosition(p.Key, p.Value.Quantity, p.Value.AveragePrice))
                    .ToList();

                return Task.FromResult(positions);
            }
        }

        // Sirf lock ke andar se call hota hai
        private BrokerOrderResult Execute(BrokerOrderRequest request)
        {
            if (request.Quantity <= 0)
                return BrokerOrderResult.Rejected("Quantity must be greater than zero.");

            if (request.Type is not (OrderType.Market or OrderType.Limit))
                return BrokerOrderResult.Rejected($"Order type {request.Type} is not supported in paper mode.");

            if (request.Price is null or <= 0)
                return BrokerOrderResult.Rejected("Paper broker needs a reference price greater than zero.");

            var symbol = request.Symbol.Trim().ToUpperInvariant();
            var isBuy = request.Side == OrderSide.Buy;
            var price = request.Price.Value;

            if (request.Type == OrderType.Market && SlippageBps != 0)
            {
                var factor = SlippageBps / 10_000m;
                price *= isBuy ? 1 + factor : 1 - factor;
            }

            _positions.TryGetValue(symbol, out var position);

            if (isBuy)
            {
                var newQuantity = position.Quantity + request.Quantity;
                var newAverage =
                    (position.Quantity * position.AveragePrice + request.Quantity * price) / newQuantity;

                _positions[symbol] = (newQuantity, newAverage);
            }
            else
            {
                if (position.Quantity < request.Quantity)
                    return BrokerOrderResult.Rejected(
                        $"Insufficient position in {symbol}: have {position.Quantity}, tried to sell {request.Quantity}.");

                var remaining = position.Quantity - request.Quantity;

                if (remaining == 0) _positions.Remove(symbol);
                else _positions[symbol] = (remaining, position.AveragePrice);
            }

            var brokerOrderId = $"PAPER-{++_orderCounter:D8}";

            return new BrokerOrderResult(
                true, brokerOrderId, OrderStatus.Filled, request.Quantity, Math.Round(price, 4), null);
        }
    }

}
