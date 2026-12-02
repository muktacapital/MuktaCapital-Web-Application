using MuktaCapital.Application.DTOs.BrokerDtos;
using MuktaCapital.Application.Interfaces.IBrokerFactory;
using static MuktaCapital.Domain.Enums.Enums;

namespace MuktaCapital.Brokers.Zerodha.ZerodhaOrderService
{

    /// <summary>
    /// Skeleton. Asli Zerodha (Kite Connect) integration tab likhna jab API key aur broker ke rules clear hon.
    /// Abhi DI mein register nahi hai, isliye Live mode galti se bhi ise nahi chalayega.
    /// </summary>
    public class ZerodhaOrderService : IBrokerOrderService
    {
        private const string NotReady = "Zerodha integration is not implemented yet.";
        public BrokerType Broker => BrokerType.Zerodha;
        public Task<BrokerOrderResult> PlaceOrderAsync(BrokerOrderRequest request, CancellationToken ct = default) =>
            throw new NotImplementedException(NotReady);
        public Task<BrokerOrderResult> GetOrderStatusAsync(string brokerOrderId, CancellationToken ct = default) =>
            throw new NotImplementedException(NotReady);

        public Task<bool> CancelOrderAsync(string brokerOrderId, CancellationToken ct = default) =>
            throw new NotImplementedException(NotReady);

        public Task<IReadOnlyList<BrokerPosition>> GetPositionsAsync(CancellationToken ct = default) =>
            throw new NotImplementedException(NotReady);
    }
}
