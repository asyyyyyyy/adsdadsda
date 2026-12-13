<div style="max-width:440px;margin:16px auto" class="stack-sm">
  <section class="blue-card">
    <p class="eyebrow-light">NARRA PESO PLATFORM</p>
    <h1 class="text-white mt-1">Sign in to your account</h1>
  </section>

  <form method="post" action="index.php?page=login" class="card card-pad stack-sm">
    <input type="hidden" name="action" value="login" />
    <div>
      <label class="row-sub fw-600" style="display:block;margin-bottom:4px">Mobile Number</label>
      <input type="tel" name="phone" placeholder="09171234567" class="input mono" required />
    </div>
    <div>
      <label class="row-sub fw-600" style="display:block;margin-bottom:4px">Password</label>
      <input type="password" name="password" placeholder="Enter password" class="input" required />
    </div>
    <button type="submit" class="btn btn-primary" style="width:100%">Log In</button>
    <p class="muted" style="text-align:center;margin-top:6px">
      New to Narra? <a href="index.php?page=register" class="text-blue fw-600">Create an account</a>
    </p>
  </form>

  <p class="muted" style="text-align:center">
    <a href="owner.php" style="color:inherit;text-decoration:none">Owner Site →</a>
  </p>
</div>
