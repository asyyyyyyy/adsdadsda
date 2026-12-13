<?php
$products = get_products();
$ownedProducts = $_SESSION['aivest']['ownedProducts'];
$totalIncome = 0.0;
foreach ($ownedProducts as $o) {
    $totalIncome += (float)$o['earnedSoFar'];
}
$nowTs = time();
?>
<section class="blue-card mb-5">
  <h1 class="text-white">My Products</h1>
  <p class="eyebrow-light mt-1">Daily income is credited automatically every 24 hours</p>
</section>

<section class="card mb-5">
  <div class="list-divide">
    <div class="list-row">
      <span class="row-sub fw-600">MY PRODUCTS</span>
      <span class="mono fw-700"><?= count($ownedProducts) ?></span>
    </div>
    <div class="list-row">
      <span class="row-sub fw-600">MY INCOME</span>
      <span class="mono fw-700 text-blue"><?= money($totalIncome) ?></span>
    </div>
  </div>
</section>

<?php if (count($ownedProducts) === 0): ?>
  <section class="card card-pad empty-box">
    <h2>No products yet</h2>
    <p class="muted mt-1">Your active plans will appear here after purchase</p>
    <a href="index.php?page=home" class="btn btn-outline mt-3">Buy Now →</a>
  </section>
<?php else: ?>
  <section class="grid-2">
    <?php foreach ($ownedProducts as $item):
      $prod = $products[$item['productId']] ?? null;
      if (!$prod) continue;
      $isCompleted = (int)$item['daysElapsed'] >= (int)$item['totalDays'];
      $remaining = max(0, (int)($item['nextPayoutAt'] ?? ($nowTs + PAYOUT_INTERVAL_SEC)) - $nowTs);
      $hh = str_pad((string)floor($remaining / 3600), 2, '0', STR_PAD_LEFT);
      $mm = str_pad((string)floor(($remaining % 3600) / 60), 2, '0', STR_PAD_LEFT);
      $ss = str_pad((string)($remaining % 60), 2, '0', STR_PAD_LEFT);
    ?>
      <div class="card card-pad stack-sm">
        <div class="flex-between">
          <div>
            <p class="text-blue fw-700" style="font-size:12px"><?= h($prod['tierLabel']) ?></p>
            <p class="row-title"><?= h($prod['name']) ?></p>
            <p class="row-sub">Started <?= h($item['purchasedAt']) ?></p>
          </div>
          <div class="row-right mono">
            <p class="row-sub">Daily (24h)</p>
            <p class="text-blue fw-700">+<?= money((float)$item['dailyIncome']) ?></p>
          </div>
        </div>
        <div class="flex-between row-sub mono">
          <span>Day <?= (int)$item['daysElapsed'] ?> of <?= (int)$item['totalDays'] ?></span>
          <span>Earned: <strong><?= money((float)$item['earnedSoFar']) ?></strong></span>
        </div>
        <div class="list-row" style="background:var(--bg);border-radius:10px;padding:10px 12px">
          <span class="row-sub fw-600"><?= $isCompleted ? 'Plan Completed' : 'Auto-payout in' ?></span>
          <span class="mono fw-700 text-blue"><?= $isCompleted ? '100 / 100 days' : "{$hh}:{$mm}:{$ss}" ?></span>
        </div>
      </div>
    <?php endforeach; ?>
  </section>
<?php endif; ?>
