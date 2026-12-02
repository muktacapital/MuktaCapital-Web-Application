using MuktaCapital.Engine.Models;
using System;
using System.Collections.Generic;
using System.Text;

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

        public RiskEngine(RiskSettings? settings = null)
        {
            _settings = settings ?? new RiskSettings();

            if (_settings.MaxOrderQuantity <= 0 || _settings.MaxOrderValue <= 0 ||
                _settings.MaxDailyLoss <= 0 || _settings.MaxOpenPositions <= 0)
                throw new ArgumentException("All risk limits must be greater than zero.", nameof(settings));
        }

        public bool KillSwitchActive => _killSwitchActive;

        public void ActivateKillSwitch() => _killSwitchActive = true;

        public void DeactivateKillSwitch() => _killSwitchActive = false;

        public RiskCheckResult Check(OrderCheckRequest order, RiskContext context)
        {
            if (order.Quantity <= 0)
                return RiskCheckResult.Deny("Quantity must be greater than zero.");

            if (order.Price <= 0)
                return RiskCheckResult.Deny("Price must be greater than zero.");

            if (order.Quantity > _settings.MaxOrderQuantity)
                return RiskCheckResult.Deny(
                    $"Quantity {order.Quantity} is above the limit of {_settings.MaxOrderQuantity}.");

            var orderValue = order.Quantity * order.Price;
            if (orderValue > _settings.MaxOrderValue)
                return RiskCheckResult.Deny(
                    $"Order value {orderValue:0.##} is above the limit of {_settings.MaxOrderValue:0.##}.");

            if (!order.IsExit)
            {
                if (_killSwitchActive)
                    return RiskCheckResult.Deny("Kill switch is active. New positions are blocked.");

                if (context.TodayRealizedPnl <= -_settings.MaxDailyLoss)
                    return RiskCheckResult.Deny(
                        $"Daily loss limit of {_settings.MaxDailyLoss:0.##} is reached. New positions are blocked.");

                if (context.OpenPositionCount >= _settings.MaxOpenPositions)
                    return RiskCheckResult.Deny(
                        $"Open positions limit of {_settings.MaxOpenPositions} is reached.");
            }

            return RiskCheckResult.Allow();
        }
    }

}
