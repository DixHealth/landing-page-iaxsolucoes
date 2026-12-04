const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const setupHeader = () => {
	const header = document.querySelector('[data-header]');
	const update = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
	update();
	window.addEventListener('scroll', update, { passive: true });
};

const setupReveal = () => {
	const STAGGER_SECONDS = 0.08;
	const targets = document.querySelectorAll('.reveal, .step, .cta');

	targets.forEach((element) => {
		const siblings = [...element.parentElement.children].filter((child) => child.classList.contains('reveal'));
		const index = siblings.indexOf(element);
		if (index > 0) element.style.setProperty('--delay', `${index * STAGGER_SECONDS}s`);
	});

	const observer = new IntersectionObserver(
		(entries) => {
			entries.forEach((entry) => {
				if (!entry.isIntersecting) return;
				entry.target.classList.add('is-visible');
				observer.unobserve(entry.target);
			});
		},
		{ threshold: 0.15 }
	);

	targets.forEach((element) => observer.observe(element));
};

const setupShowcase = () => {
	const SLIDE_MS = 6000;
	const showcase = document.querySelector('[data-showcase]');
	const tabs = [...showcase.querySelectorAll('[data-tab]')];
	const screens = showcase.querySelectorAll('[data-screen]');
	let current = 0;
	let timer = 0;

	showcase.style.setProperty('--tab-duration', `${SLIDE_MS}ms`);

	const activate = (index) => {
		current = index;
		const name = tabs[index].dataset.tab;
		tabs.forEach((tab, tabIndex) => {
			tab.classList.toggle('is-active', tabIndex === index);
			tab.setAttribute('aria-selected', String(tabIndex === index));
		});
		screens.forEach((screen) => screen.classList.toggle('is-active', screen.dataset.screen === name));
	};

	const schedule = () => {
		clearInterval(timer);
		if (prefersReducedMotion) return;
		timer = setInterval(() => {
			if (showcase.matches(':hover')) return;
			activate((current + 1) % tabs.length);
		}, SLIDE_MS);
	};

	tabs.forEach((tab, index) =>
		tab.addEventListener('click', () => {
			activate(index);
			schedule();
		})
	);

	schedule();
};

const setupChat = () => {
	const MESSAGE_MS = 1400;
	const TYPING_MS = 900;
	const RESTART_MS = 4000;
	const chat = document.querySelector('[data-chat]');
	const messages = [...chat.querySelectorAll('[data-msg]')];
	const typing = chat.querySelector('[data-typing]');
	const status = chat.querySelector('[data-chat-status]');
	const body = chat.querySelector('[data-chat-body]');
	let running = false;

	const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

	const showTyping = (visible) => {
		typing.classList.toggle('is-shown', visible);
		status.textContent = visible ? 'digitando…' : 'online';
	};

	const play = async () => {
		messages.forEach((message) => message.classList.remove('is-shown'));
		for (const message of messages) {
			if (message.classList.contains('msg--out')) {
				body.insertBefore(typing, message);
				showTyping(true);
				await wait(TYPING_MS);
				showTyping(false);
			}
			message.classList.add('is-shown');
			await wait(MESSAGE_MS);
		}
		await wait(RESTART_MS);
		play();
	};

	if (prefersReducedMotion) {
		messages.forEach((message) => message.classList.add('is-shown'));
		return;
	}

	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting || running) return;
			running = true;
			play();
		},
		{ threshold: 0.4 }
	);
	observer.observe(chat);
};

const setupAgentNetwork = () => {
	const AREA_PER_NODE = 9000;
	const HUMAN_RATIO = 0.18;
	const MAX_SPEED = 0.35;
	const LINK_DISTANCE = 120;
	const POINTER_RADIUS = 110;
	const POINTER_FORCE = 1.6;
	const MAX_PIXEL_RATIO = 2;
	const LINK_RGB = '26, 219, 238';
	const AGENT_COLOR = '#1adbee';
	const HUMAN_COLOR = '#ffffff';

	const canvas = document.querySelector('[data-network]');
	const container = canvas.parentElement;
	const context = canvas.getContext('2d');
	const pointer = { x: -Infinity, y: -Infinity };
	let nodes = [];
	let width = 0;
	let height = 0;
	let frame = 0;
	let visible = false;

	const createNode = () => ({
		x: Math.random() * width,
		y: Math.random() * height,
		vx: (Math.random() - 0.5) * MAX_SPEED,
		vy: (Math.random() - 0.5) * MAX_SPEED,
		human: Math.random() < HUMAN_RATIO,
	});

	const resize = () => {
		const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
		width = container.clientWidth;
		height = container.clientHeight;
		canvas.width = width * ratio;
		canvas.height = height * ratio;
		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		nodes = Array.from({ length: Math.round((width * height) / AREA_PER_NODE) }, createNode);
	};

	const moveNode = (node) => {
		const dx = node.x - pointer.x;
		const dy = node.y - pointer.y;
		const distance = Math.hypot(dx, dy);
		if (distance > 0 && distance < POINTER_RADIUS) {
			node.x += (dx / distance) * POINTER_FORCE;
			node.y += (dy / distance) * POINTER_FORCE;
		}
		node.x += node.vx;
		node.y += node.vy;
		if (node.x < 0 || node.x > width) node.vx *= -1;
		if (node.y < 0 || node.y > height) node.vy *= -1;
	};

	const draw = () => {
		context.clearRect(0, 0, width, height);
		context.lineWidth = 1;
		nodes.forEach((from, index) => {
			nodes.slice(index + 1).forEach((to) => {
				const distance = Math.hypot(from.x - to.x, from.y - to.y);
				if (distance >= LINK_DISTANCE) return;
				context.strokeStyle = `rgba(${LINK_RGB}, ${(1 - distance / LINK_DISTANCE) * 0.35})`;
				context.beginPath();
				context.moveTo(from.x, from.y);
				context.lineTo(to.x, to.y);
				context.stroke();
			});
		});
		nodes.forEach((node) => {
			context.fillStyle = node.human ? HUMAN_COLOR : AGENT_COLOR;
			context.beginPath();
			context.arc(node.x, node.y, node.human ? 2.8 : 1.8, 0, Math.PI * 2);
			context.fill();
		});
	};

	const tick = () => {
		nodes.forEach(moveNode);
		draw();
		frame = requestAnimationFrame(tick);
	};

	const start = () => {
		cancelAnimationFrame(frame);
		if (!width || !height) return;
		if (prefersReducedMotion || !visible || document.hidden) return draw();
		frame = requestAnimationFrame(tick);
	};

	container.addEventListener('pointermove', (event) => {
		const rect = container.getBoundingClientRect();
		pointer.x = event.clientX - rect.left;
		pointer.y = event.clientY - rect.top;
	});

	container.addEventListener('pointerleave', () => {
		pointer.x = -Infinity;
		pointer.y = -Infinity;
	});

	new ResizeObserver(() => {
		resize();
		start();
	}).observe(container);

	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		start();
	}).observe(container);

	document.addEventListener('visibilitychange', start);
};

const setupYear = () => {
	document.querySelector('[data-year]').textContent = new Date().getFullYear();
};

setupHeader();
setupReveal();
setupShowcase();
setupChat();
setupAgentNetwork();
setupYear();
