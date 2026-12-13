<?php
$prefilledInvite = strtoupper(trim((string)($_GET['i'] ?? $_GET['invite'] ?? '')));
?>
<div style="max-width:440px;margin:16px auto" class="stack-sm">
  <section class="blue-card">
    <p class="eyebrow-light">NARRA PESO PLATFORM</p>
    <h1 class="text-white mt-1">Create your Narra account</h1>
    <p class="eyebrow-light mt-1">New accounts receive an instant ₱20 welcome bonus and a unique referral code.</p>
  </section>

  <form method="post" action="index.php?page=register" class="card card-pad stack-sm">
    <input type="hidden" name="action" value="register" />
    <div>
      <label class="row-sub fw-600" style="display:block;margin-bottom:4px">Mobile Number</label>
      <input type="tel" name="phone" placeholder="09171234567" class="input mono" required />
    </div>
    <div>
      <label class="row-sub fw-600" style="display:block;margin-bottom:4px">Password</label>
      <input type="password" name="password" placeholder="At least 6 characters" class="input" required />
    </div>
    <div>
      <label class="row-sub fw-600" style="display:block;margin-bottom:4px">Confirm Password</label>
      <input type="password" name="confirm_password" placeholder="Re-enter password" class="input" required />
    </div>
    <div>
      <label class="row-sub fw-600" style="display:block;margin-bottom:4px">
        Invite Code <?= $prefilledInvite !== '' ? '(Auto-filled from invite link)' : '(Required)' ?>
      </label>
      <input
        type="text"
        name="invite_code"
        value="<?= h($prefilledInvite) ?>"
        placeholder="Enter invite code"
        class="input mono"
        style="text-transform:uppercase"
        required
      />
    </div>
    <button type="submit" class="btn btn-primary" style="width:100%">Register (+₱20 Bonus)</button>
    <p class="muted" style="text-align:center;margin-top:6px">
      Already have an account? <a href="index.php?page=login" class="text-blue fw-600">Log In</a>
    </p>
  </form>
</div>
