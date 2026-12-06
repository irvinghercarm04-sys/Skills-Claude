<?php
declare(strict_types=1);

// Inicio: lista de negocios.
require __DIR__ . '/../app/admin.php';
require_login();

$rows = db()->query(
    'SELECT b.id, b.name, b.slug, b.active, b.logo, b.template, b.color_primary,
            (SELECT COUNT(*) FROM items i WHERE i.business_id = b.id) AS n_items
     FROM businesses b ORDER BY b.active DESC, b.name'
)->fetchAll();
$tpls = templates();

admin_header('Negocios');
?>
<div class="head-row">
  <h1>Negocios <span class="count"><?= count($rows) ?></span></h1>
</div>
<a class="btn block big" href="business.php">＋ Nuevo negocio</a>

<?php if (!$rows): ?>
  <div class="empty-state">
    <p>Todavía no tienes negocios.</p>
    <p class="help">Toca <b>Nuevo negocio</b> para crear el primer menú.</p>
  </div>
<?php endif; ?>

<ul class="biz-list">
<?php foreach ($rows as $r): $col = valid_color($r['color_primary'], $tpls[$r['template']]['primary'] ?? '#5b3df5'); ?>
  <li>
    <a class="biz" href="business.php?id=<?= (int)$r['id'] ?>">
      <?php if ($r['logo']): ?><img class="biz-logo" src="<?= e(upload_url($r['logo'])) ?>" alt="" width="52" height="52" loading="lazy">
      <?php else: ?><span class="biz-logo ph-logo" style="background:<?= e($col) ?>;color:<?= e(on_color($col)) ?>"><?= e(mb_strtoupper(mb_substr($r['name'], 0, 1))) ?></span><?php endif; ?>
      <span class="biz-txt">
        <b><?= e($r['name']) ?></b>
        <small>/<?= e($r['slug']) ?> · <?= (int)$r['n_items'] ?> platillos</small>
      </span>
      <span class="pill <?= $r['active'] ? 'on' : 'off' ?>"><?= $r['active'] ? 'Activo' : 'Inactivo' ?></span>
    </a>
  </li>
<?php endforeach; ?>
</ul>
<?php admin_footer();
