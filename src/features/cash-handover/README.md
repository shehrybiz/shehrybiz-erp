# cash-handover

Store users log `bank_deposit` or `admin_handover` with optional slip photo (R2 `cash-handovers`).

Admin Sales page embeds daily reconciliation:

`Expected = Opening(0) + Cash sales − Cash expenses − Cash advances − Cash bills`

Variance = Expected − sum(handovers). Admin can mark handovers verified.
