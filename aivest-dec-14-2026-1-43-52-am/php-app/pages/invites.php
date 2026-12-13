<?php
$inviteCode = $_SESSION['aivest']['inviteCode'];
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$basePath = rtrim(dirname($_SERVER['PHP_SELF'] ?? '/index.php'), '/\\');
$shortPath = '/?i=' . $inviteCode;
$inviteLink = $scheme . '://' . $host . $basePath . $shortPath;
$members = $_SESSION['aivest']['teamMembers'];
$tiers = [
    ['level' => 1, 'label' => 'Level 1 5%', 'users' => 0, 'income' => 0.0],
    ['level' => 2, 'label' => 'Level 2 2%', 'users' => 0, 'income' => 0.0],
    ['level' => 3, 'label' => 'Level 3 1%', 'users' => 0, 'income' => 0.0],
];
$totalComm = 0.0;
foreach ($members as $m) {
    $idx = (int)$m['level'] - 1;
    if (isset($tiers[$idx])) {
        $tiers[$idx]['users']++;
        $tiers[$idx]['income'] += (float)$m['commissionEarned'];
    }
    $totalComm += (float)$m['commissionEarned'];
}
?>
<section class="card card-pad stack-sm mb-5">
  <p class="eyebrow">01. INVITE CODE</p>
  <div class="list-row" style="padding:8px 0">
    <div>
      <p class="row-sub">INVITE CODE</p>
      <p class="mono fw-700"><?= h($inviteCode) ?></p>
    </div>
    <button type="button" class="btn btn-outline" onclick="copyInviteLink('<?= h($inviteCode) ?>', this)">Copy</button>
  </div>
  <div class="list-row" style="padding:8px 0;border-top:1px solid var(--border)">
    <div style="min-width:0;flex:1">
      <p class="row-sub">INVITE LINK</p>
      <a href="<?= h($inviteLink) ?>" class="mono row-sub text-blue" style="display:block;overflow:hidden;text-overflow:ellipsis"><?= h($shortPath) ?></a>
    </div>
    <button type="button" class="btn btn-outline" onclick="copyInviteLink('<?= h($inviteLink) ?>', this)">Copy</button>
  </div>

  <form method="post" action="index.php?page=invites" class="form-row mt-2">
    <input type="hidden" name="action" value="simulate_invite" />
    <input type="text" name="friend_name" placeholder="Friend name (test 5% bonus)" class="input" required />
    <select name="tier_price" class="input" style="max-width:110px">
      <option value="200">₱200</option>
      <option value="500">₱500</option>
      <option value="1000">₱1,000</option>
      <option value="1500">₱1,500</option>
      <option value="5000">₱5,000</option>
      <option value="10000">₱10,000</option>
      <option value="15000">₱15,000</option>
      <option value="20000">₱20,000</option>
    </select>
    <button type="submit" class="btn btn-primary">Add Friend</button>
  </form>
</section>

<section class="card mb-5" style="overflow:hidden">
  <div class="card-pad" style="padding-bottom:12px">
    <p class="eyebrow">02. COMMISSION RATE</p>
  </div>
  <table class="comm-table">
    <thead>
      <tr>
        <th>Commission Rate</th>
        <th style="text-align:center">Invited Users</th>
        <th style="text-align:right">Commission Income</th>
      </tr>
    </thead>
    <tbody>
      <?php foreach ($tiers as $t): ?>
        <tr>
          <td><?= h($t['label']) ?></td>
          <td class="mono" style="text-align:center"><?= $t['users'] ?></td>
          <td class="mono text-blue fw-700" style="text-align:right"><?= money($t['income']) ?></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
  <div class="grid-2-tight" style="border-top:1px solid var(--border)">
    <div class="card-pad">
      <p class="stat-lg mono"><?= count($members) ?></p>
      <p class="row-sub">SUCCESSFUL INVITES</p>
    </div>
    <div class="card-pad" style="border-left:1px solid var(--border)">
      <p class="stat-lg mono text-blue"><?= money($totalComm) ?></p>
      <p class="row-sub">COMMISSION EARNED</p>
    </div>
  </div>
</section>

<section class="card card-pad stack-sm">
  <p class="eyebrow">03. RULES</p>
  <p class="muted">01 · Receive a 5% reward when a direct invited friend purchases a plan.</p>
  <p class="muted">02 · Level 1 team members earn you 5% referral commission.</p>
  <p class="muted">03 · Level 2 team members earn you 2% referral commission.</p>
  <p class="muted">04 · Level 3 team members earn you 1% referral commission.</p>
</section>
