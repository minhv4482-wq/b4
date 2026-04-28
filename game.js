(function (d) {

    const createComponent = (content, className) => {
        const component = d.createElement('div');
        if (className) component.className = className;
        if (content === undefined || content === null) return component;
        
        const typeStr = Object.prototype.toString.apply(content);
        if (typeStr === '[object String]') {
            component.textContent = content;
        } else if (typeStr === '[object Array]') {
            content.forEach(item => item && component.appendChild(item));
        } else {
            component.appendChild(content);
        }
        return component;
    }

    let lastScene = null;

    // 加载拼图图片列表
    const loadImgList = (number = 1, list = []) => {
        return new Promise((resolve, reject) => {
            const img = document.createElement('img');
            img.onload = () => loadImgList(number + 1, [...list, number]).then(resolve).catch(reject);
            img.onerror = () => resolve(list);
            img.src = `target/${number}.jpg`;
        });
    };

    // 显示加载界面
    const showLoading = (ele) => {
        const scene = createComponent(null, 'scene loading-scene');
        const loadedText = createComponent('0%', 'pro');
        const barLoaded = createComponent(null, 'bar box loaded');
        const barAll = createComponent(barLoaded, 'bar box all');
        
        barAll.style.borderRadius = '1em';
        barLoaded.style.width = '0%';

        scene.appendChild(loadedText);
        scene.appendChild(barAll);

        lastScene && ele.removeChild(lastScene);
        ele.appendChild(scene);
        lastScene = scene;

        let progress = 0;
        let picList = null;
        const progressTimer = setInterval(() => {
            progress += Math.floor(Math.random() * 8);
            const displayProgress = Math.min(progress, picList ? 100 : 95);
            loadedText.textContent = `${displayProgress}%`;
            barLoaded.style.width = `${displayProgress}%`;

            if (picList && progress >= 100) {
                clearInterval(progressTimer);
                setTimeout(() => showLevelScene(ele, picList, 0), 500);
            }
        }, 300);

        loadImgList().then(pics => picList = pics);
    };

    // 显示难度选择界面
    const showLevelScene = (ele, list, picIndex = 0) => {
        const scene = createComponent(null, 'scene level-scene');
        const title = createComponent('CHOOSE DIFFICULTY', 'title');

        const pic = document.createElement('img');
        pic.src = `target/${list[picIndex]}.jpg`;
        pic.alt = `Puzzle Image ${picIndex + 1}`;

        // 上一张/下一张按钮
        const prevBtn = createComponent(null, 'prev');
        const nextBtn = createComponent(null, 'next');

        prevBtn.addEventListener('touchend', () => {
            picIndex = (picIndex + list.length - 1) % list.length;
            pic.src = `target/${list[picIndex]}.jpg`;
        });
        nextBtn.addEventListener('touchend', () => {
            picIndex = (picIndex + 1) % list.length;
            pic.src = `target/${list[picIndex]}.jpg`;
        });

        const picsContainer = createComponent([prevBtn, pic, nextBtn], 'pics');
        const level1 = createComponent('EASY : 3 x 3', 'box level');
        const level2 = createComponent('NORMAL : 4 x 4', 'box level');
        const level3 = createComponent('HARD : 5 x 5', 'box level');

        // 难度按钮点击事件
        level1.addEventListener('touchend', () => showGameScene(ele, 3, list, picIndex, pic.src));
        level2.addEventListener('touchend', () => showGameScene(ele, 4, list, picIndex, pic.src));
        level3.addEventListener('touchend', () => showGameScene(ele, 5, list, picIndex, pic.src));

        scene.appendChild(title);
        scene.appendChild(picsContainer);
        scene.appendChild(level1);
        scene.appendChild(level2);
        scene.appendChild(level3);
        
        lastScene && ele.removeChild(lastScene);
        ele.appendChild(scene);
        lastScene = scene;
    };

    // 获取可移动的位置
    function getMoveablePositions(position, level) {
        const result = [];
        // 上
        if (position >= level) result.push(position - level);
        // 下
        if (position + level < level * level) result.push(position + level);
        // 左
        if (position % level !== 0) result.push(position - 1);
        // 右
        if (position % level !== level - 1) result.push(position + 1);
        return result;
    }

    // 创建拼图网格
    function makeGrid(level, pic) {
        const gridBox = createComponent(null, 'box grid-box');
        const total = level * level;
        const gridList = [];

        // 创建所有拼图块
        for (let i = 0; i < total; i++) {
            const gridItem = createComponent(null, `grid grid-${total} grid-${i}-${total}`);
            if (i !== total - 1) gridItem.style.backgroundImage = `url("${pic}")`;
            gridItem.setAttribute('data-index', (i + 1) % total);

            // 计算背景位置
            const row = Math.floor(i / level);
            const col = i % level;
            const posX = `max(${0 - col * 90 / level}vw, ${0 - col * 90 / level}vh)`;
            const posY = `max(${0 - row * 90 / level}vw, ${0 - row * 90 / level}vh)`;
            gridItem.style.backgroundPositionX = posX;
            gridItem.style.backgroundPositionY = posY;

            // 随机插入（打乱顺序）
            const randomIndex = Math.floor(Math.random() * (gridList.length + 1));
            gridList.splice(randomIndex, 0, gridItem);
            gridBox.appendChild(gridItem);
        }

        // 校验拼图可解性
        let inversionCount = 0;
        let emptyTileRow = 0;
        gridList.forEach((item, index) => {
            const tileValue = parseInt(item.getAttribute('data-index'));
            if (tileValue === 0) {
                emptyTileRow = Math.floor(index / level);
                return;
            }
            // 计算逆序数
            for (let j = index + 1; j < gridList.length; j++) {
                const compareValue = parseInt(gridList[j].getAttribute('data-index'));
                if (compareValue !== 0 && compareValue < tileValue) inversionCount++;
            }
        });

        // 确保拼图可解
        if ((inversionCount + emptyTileRow) % 2 === level % 2) {
            return makeGrid(level, pic);
        }

        // 初始化位置和可移动状态
        let movablePositions = [];
        let emptyGrid = null;

        gridList.forEach((item, index) => {
            const row = Math.floor(index / level);
            const col = index % level;
            // 设置拼图块位置
            item.style.top = `min(${row * 90 / level + 1}vw, ${row * 90 / level + 1}vh)`;
            item.style.left = `min(${col * 90 / level + 1}vw, ${col * 90 / level + 1}vh)`;
            item.setAttribute('data-position', index);

            // 找到空白块
            if (parseInt(item.getAttribute('data-index')) === 0) {
                movablePositions = getMoveablePositions(index, level);
                emptyGrid = item;
            }
        });

        // 拼图块点击事件
        gridBox.addEventListener('touchend', (event) => {
            const target = event.target;
            if (!target.classList.contains('grid') || target === emptyGrid) return;

            const currentPos = parseInt(target.getAttribute('data-position'));
            if (movablePositions.includes(currentPos)) {
                // 交换位置
                const tempTop = target.style.top;
                const tempLeft = target.style.left;
                target.style.top = emptyGrid.style.top;
                target.style.left = emptyGrid.style.left;
                emptyGrid.style.top = tempTop;
                emptyGrid.style.left = tempLeft;

                // 更新位置属性
                const tempPos = target.getAttribute('data-position');
                target.setAttribute('data-position', emptyGrid.getAttribute('data-position'));
                emptyGrid.setAttribute('data-position', tempPos);

                // 更新可移动位置
                movablePositions = getMoveablePositions(parseInt(tempPos), level);
                // 触发步数更新事件
                gridBox.dispatchEvent(new Event("step"));
            }
        });

        // 检查是否完成
        const checkFinished = () => {
            return gridList.every((item) => {
                const index = parseInt(item.getAttribute('data-index'));
                const position = parseInt(item.getAttribute('data-position'));
                return index === (position + 1) % total;
            });
        };

        return [gridBox, checkFinished];
    }

    // 显示游戏界面
    const showGameScene = (ele, level, list, picIndex, pic) => {
        const scene = createComponent(null, 'scene game-scene');
        let steps = 0;
        const stepInfo = createComponent(steps.toString(), 'step-info');
        const [grid, checkFinished] = makeGrid(level, pic);
        
        // 按钮
        const backBtn = createComponent('Back', 'action-btn box');
        const refreshBtn = createComponent('Restart', 'action-btn box');
        const actionInfo = createComponent([backBtn, refreshBtn], 'action-info');

        // 按钮事件
        backBtn.addEventListener('touchend', () => showLevelScene(ele, list, picIndex));
        refreshBtn.addEventListener('touchend', () => showGameScene(ele, level, list, picIndex, pic));
        
        // 组装界面
        scene.appendChild(createComponent(stepInfo, 'step-block'));
        scene.appendChild(grid);
        scene.appendChild(createComponent(actionInfo, 'action-block'));

        // 步数更新+完成检测
        grid.addEventListener('step', () => {
            steps++;
            stepInfo.textContent = steps;
            if (checkFinished()) {
                loadModal('Congratulations!', `You completed the puzzle in ${steps} steps!`, 
                    () => showLevelScene(ele, list, picIndex));
            }
        });
        
        lastScene && ele.removeChild(lastScene);
        ele.appendChild(scene);
        lastScene = scene;
    };

    // 初始化游戏
    showLoading(d.body);

})(document);