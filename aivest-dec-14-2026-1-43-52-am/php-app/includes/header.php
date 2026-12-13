<?php
$navItems = [
    'home' => 'Home',
    'products' => 'Products',
    'invites' => 'Invites',
    'wallet' => 'Wallet',
];
$currentUser = get_current_user_account();
$pageTitle = $navItems[$page] ?? ($page === 'register' ? 'Register' : 'Log In');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Narra — <?= h($pageTitle) ?></title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Outfit:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/style.css" />
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="index.php?page=<?= $currentUser ? 'home' : 'login' ?>" class="brand">
        <span class="brand-mark" aria-hidden="true">N</span>
        <span class="brand-name">Narra</span>
      </a>

      <?php if ($currentUser): ?>
        <nav class="nav" aria-label="Main navigation">
          <?php foreach ($navItems as $slug => $label): ?>
            <a
              href="index.php?page=<?= h($slug) ?>"
              class="nav-link <?= $page === $slug ? 'is-active' : '' ?>"
            >
              <?= h($label) ?>
            </a>
          <?php endforeach; ?>
        </nav>

        <div class="user-label mono"><?= h($currentUser['phone']) ?></div>
      <?php endif; ?>
    </div>
  </header>

  <main class="container main-content">
    <?php if ($flash): ?>
      <div class="flash <?= $flash['isError'] ? 'flash-error' : 'flash-ok' ?>" role="status">
        <?= h($flash['message']) ?>
      </div>
    <?php endif; ?>
