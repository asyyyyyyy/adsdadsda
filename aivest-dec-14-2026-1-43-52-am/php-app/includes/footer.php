  </main>
  <script>
    function copyInviteLink(url, btn) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () {
          var original = btn.textContent;
          btn.textContent = 'Copied';
          setTimeout(function () { btn.textContent = original; }, 1800);
        });
      }
    }
  </script>
</body>
</html>
