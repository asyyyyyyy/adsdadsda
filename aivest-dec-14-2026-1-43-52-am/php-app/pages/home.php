<?php
$products = get_products();
$balance = (float)$_SESSION['aivest']['balance'];
$latestTx = $_SESSION['aivest']['transactions'][0] ?? null;
?>
<section class="blue-card mb-5">
  <p class="eyebrow-light">Narra Peso Account</p>
  <p class="balance-label">BALANCE</p>
  <p class="balance-amount mono"><?= money($balance) ?></p>

  <div class="action-trio">
    <a href="index.php?page=wallet#deposit" class="glass-btn">Deposit</a>
    <a href="index.php?page=wallet#withdraw" class="glass-btn">Withdraw</a>
    <a href="index.php?page=wallet#support" class="glass-btn">Support</a>
  </div>

  <?php if ($latestTx): ?>
    <p class="notice-line">
      Latest: <?= h($latestTx['title']) ?> (<?= money((float)$latestTx['amount']) ?>)
    </p>
  <?php endif; ?>
</section>

<section class="stack-sm">
  <div class="section-head">
    <h2>Daily Income Plans</h2>
    <span class="muted">100-day active term</span>
  </div>

  <div class="grid-2">
    <?php foreach ($products as $prod): ?>
      <div class="card plan-card">
        <div class="plan-info">
          <p class="plan-title"><?= h($prod['tierLabel']) ?> · <?= h($prod['name']) ?></p>
          <p class="row-sub">Daily Income</p>
          <p class="plan-daily mono">+<?= money((float)$prod['dailyIncome']) ?></p>
          <p class="row-sub mono">Income Cap <?= money((float)$prod['incomeCap']) ?> · <?= (int)$prod['durationDays'] ?> days</p>
        </div>

        <form method="post" action="index.php?page=home" class="plan-action">
          <input type="hidden" name="action" value="buy_product" />
          <input type="hidden" name="product_id" value="<?= h($prod['id']) ?>" />
          <span class="plan-price mono"><?= money((float)$prod['price']) ?></span>
          <button type="submit" class="btn-pill">Buy Now</button>
        </form>
      </div>
    <?php endforeach; ?>
  </div>
</section>
