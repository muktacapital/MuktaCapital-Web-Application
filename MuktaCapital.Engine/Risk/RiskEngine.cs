using MuktaCapital.Domain.Constants;
using MuktaCapital.Engine.Models;

namespace MuktaCapital.Engine.Risk
{
    /// <summary>
    /// Signal aur order ke beech ka gate: Signal -> RiskEngine.Check -> Order.
    /// Kill switch aur limits sirf naye positions rokte hain; position band karne wale orders (IsExit) hamesha chalte hain.
    /// </summary>
    public class RiskEngine
    {
        private readonly RiskSettings _settings;
        private volatile bool _killSwitchActive;

        /// <summary>
        /// Initializes the RiskEngine with the specified risk settings or default
        /// settings when none are provided. Validates all configured risk limits,
        /// including maximum order quantity, order value, daily loss, and open
        /// positions, ensuring that all limits are greater than zero.
        /// </summary>
        public RiskEngine(RiskSettings? settings = null)
        {
            _settings = settings ?? new RiskSettings();

            if (_settings.MaxOrderQuantity <= 0 || _settings.MaxOrderValue <= 0 ||
                _settings.MaxDailyLoss <= 0 || _settings.MaxOpenPositions <= 0)
                throw new ArgumentException(RiskMessages.AllRiskLimitsMustBeGreaterThanZero, nameof(settings));
        }
        /// <summary>
        /// Gets a value indicating whether the kill switch is currently active.
        /// When active, new trading positions are blocked while exit orders
        /// remain permitted.
        /// </summary>
        public bool KillSwitchActive => _killSwitchActive;

        /// <summary>
        /// Activates the risk engine's kill switch to prevent new trading positions
        /// from being opened. Exit orders remain permitted to allow existing
        /// positions to be closed.
        /// </summary>
        public void ActivateKillSwitch() => _killSwitchActive = true;

        /// <summary>
        /// Deactivates the risk engine's kill switch, allowing new trading positions
        /// to pass through the standard risk validation process, subject to
        /// configured risk limits.
        /// </summary>
        public void DeactivateKillSwitch() => _killSwitchActive = false;

        /// <summary>
        /// Evaluates an order request against the configured risk management rules
        /// before order execution. Validates order quantity, price, maximum order
        /// value, kill switch status, daily realized loss, and maximum open positions.
        /// Applies additional restrictions to new entry orders while allowing exit
        /// orders to close existing positions regardless of kill switch, daily loss,
        /// or open position limits. Returns a RiskCheckResult indicating whether
        /// the order is allowed or denied with a reason.
        /// </summary>
        public RiskCheckResult Check(OrderCheckRequest order, RiskContext context)
        {
            if (order.Quantity <= 0)
                return RiskCheckResult.Deny(RiskMessages.PriceMustBeGreaterThanZero);

            if (order.Price <= 0)
                return RiskCheckResult.Deny(RiskMessages.PriceMustBeGreaterThanZero);

            if (order.Quantity > _settings.MaxOrderQuantity)
                return RiskCheckResult.Deny(
                    string.Format(RiskMessages.QuantityAboveLimit, order.Quantity, _settings.MaxOrderQuantity));
            var orderValue = order.Quantity * order.Price;
            if (orderValue > _settings.MaxOrderValue)
                return RiskCheckResult.Deny(
                    string.Format(RiskMessages.OrderValueAboveLimit, orderValue, _settings.MaxOrderValue));
            if (!order.IsExit)
            {
                if (_killSwitchActive)
                    return RiskCheckResult.Deny(RiskMessages.KillSwitchActive);
                if(context.TodayRealizedPnl <= -_settings.MaxDailyLoss)
                     return RiskCheckResult.Deny(string.Format(RiskMessages.DailyLossLimitReached, _settings.MaxDailyLoss));
                if (context.OpenPositionCount >= _settings.MaxOpenPositions)
                    return RiskCheckResult.Deny(
                        string.Format(RiskMessages.OpenPositionsLimitReached, _settings.MaxOpenPositions));
            }

            return RiskCheckResult.Allow();
        }
    }

}
