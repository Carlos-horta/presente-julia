// --- CONFIGURAÇÃO INICIAL DO PHASER ---
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};


// --- INICIALIZAÇÃO DO JOGO ---
const game = new Phaser.Game(config);


// --- VARIÁVEIS GLOBAIS ---
let player;
let platforms;
let cursors;
let gabigols;
let hulks;
let keys;
let lives;
let livesText;
let hulkProjectiles;
let julia;
let isGameEnding;
let isGameOver;


// --- FUNÇÕES PRINCIPAIS DA CENA ---

function preload() {
    this.load.spritesheet('cacau', 'cacau_spritesheet.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('gabigol', 'gabigol_spritesheet.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('hulk', 'hulk_spritesheet.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('bola', 'bola.png');
    this.load.spritesheet('julia', 'julia_spritesheet.png', { frameWidth: 57, frameHeight: 57 });
    this.load.image('heart', 'heart.png');
}

function create() {
    isGameEnding = false;
    isGameOver = false;
    lives = 3;

    const worldWidth = config.width * 6;
    this.physics.world.setBounds(0, 0, worldWidth, config.height + 200);
    this.cameras.main.setBackgroundColor('#87CEEB');
    this.cameras.main.setBounds(0, 0, worldWidth, config.height);

    let graphics = this.make.graphics({x:0, y:0, add:false});
    graphics.fillStyle(0x663300); graphics.fillRect(0, 0, 64, 50); 
    graphics.lineStyle(4, 0x331a00); graphics.strokeRect(0, 0, 64, 50);
    graphics.generateTexture('ground', 64, 50);

    platforms = this.physics.add.staticGroup();
    for (let i = 0; i < 15; i++) { platforms.create(i * 64, 584, 'ground').setOrigin(0,0).refreshBody(); }
    platforms.create(1300, 500, 'ground').setOrigin(0,0).refreshBody();
    platforms.create(1550, 420, 'ground').setOrigin(0,0).refreshBody();
    for (let i = 0; i < 10; i++) { platforms.create(1800 + (i * 64), 584, 'ground').setOrigin(0,0).refreshBody(); }
    platforms.create(2600, 500, 'ground').setOrigin(0,0).refreshBody();
    platforms.create(2850, 420, 'ground').setOrigin(0,0).refreshBody();
    platforms.create(3100, 500, 'ground').setOrigin(0,0).refreshBody();
    for (let i = 0; i < 8; i++) { platforms.create(3400 + (i * 64), 584, 'ground').setOrigin(0,0).refreshBody(); }
    for (let i = 0; i < 15; i++) { platforms.create(4100 + (i * 64), 584, 'ground').setOrigin(0,0).refreshBody(); }

    player = this.physics.add.sprite(100, 450, 'cacau');
    player.setBounce(0.1);
    player.setCollideWorldBounds(true);
    this.cameras.main.startFollow(player, true, 0.08, 0.08);

    livesText = this.add.text(16, 16, 'Vidas: 3', { fontSize: '24px', fill: '#000', stroke: '#fff', strokeThickness: 4 });
    livesText.setScrollFactor(0);

    this.anims.create({ key: 'parado', frames: [ { key: 'cacau', frame: 0 } ], frameRate: 20 });
    this.anims.create({ key: 'andar', frames: [ { key: 'cacau', frame: 1 } ], frameRate: 10, repeat: -1 });
    this.anims.create({ key: 'gabigol_static', frames: [ { key: 'gabigol', frame: 0 } ], frameRate: 20 });
    this.anims.create({ key: 'hulk_static', frames: [ { key: 'hulk', frame: 0 } ], frameRate: 20 });
    this.anims.create({ key: 'julia_static', frames: [ { key: 'julia', frame: 0 } ], frameRate: 20 });
    this.physics.add.collider(player, platforms);
    
    cursors = this.input.keyboard.createCursorKeys();
    keys = this.input.keyboard.addKeys('W,A,D');

    gabigols = this.physics.add.group();
    this.physics.add.collider(gabigols, platforms);
    this.physics.add.overlap(player, gabigols, hitGabigol, null, this);
    createGabigol(this, 500, 500, {left: 50, right: 900});
    createGabigol(this, 800, 500, {left: 50, right: 900});
    createGabigol(this, 2850, 300, {left: 2850, right: 2900}); 
    createGabigol(this, 3100, 400, {left: 3100, right: 3150});
    
    hulks = this.physics.add.group();
    this.physics.add.collider(hulks, platforms);
    this.physics.add.collider(player, hulks, hitHulk, null, this);
    createHulk(this, 2200, 480);
    createHulk(this, 3700, 480);

    hulkProjectiles = this.physics.add.group();
    this.physics.add.collider(hulkProjectiles, platforms, (projectile) => projectile.destroy());
    this.physics.add.overlap(player, hulkProjectiles, hitByProjectile, null, this);

    this.hulkTimer = this.time.addEvent({ delay: 2000, callback: hulkShoot, callbackScope: this, loop: true });
    
    julia = this.physics.add.sprite(4500, 527, 'julia');
    this.physics.add.collider(julia, platforms);
    julia.anims.play('julia_static');
    
    this.physics.add.overlap(player, julia, beginEndScene, null, this);
}

function update() {
    if (isGameEnding || isGameOver) return;

    if (cursors.left.isDown || keys.A.isDown) { player.body.setVelocityX(-160); player.anims.play('andar', true); player.flipX = true; } 
    else if (cursors.right.isDown || keys.D.isDown) { player.body.setVelocityX(160); player.anims.play('andar', true); player.flipX = false; } 
    else { player.body.setVelocityX(0); player.anims.play('parado', true); }
    if ((cursors.up.isDown || keys.W.isDown) && player.body.blocked.down) { player.body.setVelocityY(-350); }
    if (player.y > config.height) { loseLife.call(this); }

    gabigols.children.iterate(function (gabigol) {
        if (gabigol.patrolLimits) {
            if (gabigol.x < gabigol.patrolLimits.left) { gabigol.body.setVelocityX(100); } 
            else if (gabigol.x > gabigol.patrolLimits.right) { gabigol.body.setVelocityX(-100); }
        }
        if (gabigol.body.velocity.x > 0) { gabigol.flipX = false; } else { gabigol.flipX = true; }
    });
    hulks.children.iterate(function (hulk) {
        if (player.x < hulk.x) { hulk.flipX = true; } else { hulk.flipX = false; }
    });
}


// --- FUNÇÕES AUXILIARES ---
function createGabigol(scene, x, y, patrolLimits) { const gabigol = gabigols.create(x, y, 'gabigol'); gabigol.patrolLimits = patrolLimits; gabigol.body.setVelocityX(100); gabigol.anims.play('gabigol_static', true); }
function createHulk(scene, x, y) { const hulk = hulks.create(x, y, 'hulk'); hulk.setCollideWorldBounds(true); hulk.setBounce(0); hulk.anims.play('hulk_static', true); hulk.health = 2; }
function hitGabigol(player, gabigol) { if (isGameOver || isGameEnding) return; if (player.body.velocity.y > 0) { gabigol.destroy(); player.body.setVelocityY(-200); } else { loseLife.call(this); } }
function hitHulk(player, hulk) { if (isGameOver || isGameEnding) return; if (player.body.blocked.down && hulk.body.touching.up) { hulk.health--; player.body.setVelocityY(-200); hulk.setTint(0xff0000); this.time.delayedCall(100, () => { hulk.clearTint(); }); if (hulk.health <= 0) { hulk.destroy(); } } else { loseLife.call(this); } }

function loseLife() {
    if (isGameEnding || isGameOver) return;
    lives--;
    livesText.setText('Vidas: ' + lives);

    if (lives === 0) {
        isGameOver = true;
        this.physics.pause();
        this.hulkTimer.paused = true;
        player.setTint(0xff0000);
        
        this.add.text(this.cameras.main.midPoint.x, this.cameras.main.midPoint.y, 'SE FUDEU', { 
            fontSize: '100px', fill: '#ff0000', stroke: '#000', strokeThickness: 8 
        }).setOrigin(0.5).setScrollFactor(0);

        this.input.once('pointerdown', () => this.scene.restart());
        this.time.delayedCall(2000, () => this.scene.restart());
    } else {
        player.setPosition(100, 450);
        player.setVelocity(0, 0);
    }
}

function hulkShoot() { if (isGameEnding || isGameOver) return; hulks.children.iterate(function (hulk) { if (hulk && hulk.active) { const projectile = hulkProjectiles.create(hulk.x, hulk.y - 20, 'bola'); projectile.body.setAllowGravity(false); const velocity = hulk.flipX ? -300 : 300; projectile.setVelocityX(velocity); } }); }
function hitByProjectile(player, projectile) { if (isGameOver || isGameEnding) return; projectile.destroy(); loseLife.call(this); }

function beginEndScene() {
    if (isGameEnding) return;
    isGameEnding = true;
    this.physics.pause();
    this.hulkTimer.paused = true;
    player.anims.play('andar');

    this.tweens.add({
        targets: player,
        x: julia.x - 40,
        duration: 1500,
        ease: 'Linear',
        onComplete: () => {
            player.anims.play('parado');
            const heart = this.add.image(julia.x - 20, julia.y - 50, 'heart');
            heart.setScale(0.5);
            this.add.text(this.cameras.main.midPoint.x, this.cameras.main.midPoint.y, 'FIM', { 
                fontSize: '100px', fill: '#fff', stroke: '#000', strokeThickness: 6 
            }).setOrigin(0.5).setScrollFactor(0);
        }
    });
}