(() => {
  // [DIY导出-运行时计划] 只把编辑器快照转换为 ExtraDIYList JSON 与待生成的透明贴图任务。
  // PNG 光栅化、资源编译和 DLL 构建由后续独立层处理，不能混入工程文件保存流程。
  const RUNTIME_RESOURCE_ID_START = 30000;

  function asFiniteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function runtimeCondition(value, fallback = 'true') {
    const text = String(value ?? '').trim();
    return text || fallback;
  }

  function actionName(value) {
    return String(value ?? '').replace(/[^A-Za-z0-9_]/gu, '_') || 'item';
  }

  function quoteRuntimeName(value) {
    return JSON.stringify(String(value ?? ''));
  }

  // [DIY导出-运行时变量] 制作器快照把数值暂存为字符串；ExtraDIYList 则严格区分
  // bool / int / float。这里在导出边界一次性转换，绝不把编辑器内部字符串直接交给运行时。
  function runtimeVariableValue(entry) {
    const type = String(entry?.type ?? 'int');
    const source = String(entry?.value ?? '').trim();
    if (type === 'bool') return source === 'true';
    if (type === 'int' || type === 'float') {
      const number = Number(source);
      if (!Number.isFinite(number)) throw new Error(`变量“${entry?.name ?? ''}”不是有效数值`);
      return number;
    }
    // Config 的 string / const 当前不参与运行期数值表达式，仍保留其文本配置。
    return String(entry?.value ?? '');
  }

  function exportVariables(snapshot) {
    const scopes = snapshot?.variables?.scopes ?? {};
    const save = Object.fromEntries((scopes.Save ?? []).map((entry) => [entry.name, [entry.type, runtimeVariableValue(entry)]]));
    const data = Object.fromEntries((scopes.Data ?? []).map((entry) => [entry.name, [entry.type, runtimeVariableValue(entry)]]));
    const config = Object.fromEntries((scopes.Config ?? []).map((entry) => [entry.name, runtimeVariableValue(entry)]));
    // config 必须作为根首项，供 ExtraDIYList 注册阶段创建独立配置文件。
    return { config, Save: save, Data: data };
  }

  function variableReference(variables, reference) {
    const scope = String(reference?.scope ?? '');
    const id = String(reference?.id ?? '');
    const entry = variables?.scopes?.[scope]?.find((item) => String(item?.id) === id);
    return entry ? `${scope}.${entry.name}` : null;
  }

  // 用稳定的“生成任务键”分配资源号，保证同一次导出内的 Image(ID) 引用一致。
  function createRuntimeJsonExportPlan(snapshot, {
    resourceIdStart = RUNTIME_RESOURCE_ID_START,
    levelDiyBytesById = new Map(),
    resolveNativeAddress = null,
    resolveNativeResourceGroup = null,
  } = {}) {
    const project = structuredClone(snapshot ?? {});
    const scenes = Array.isArray(project?.scenes?.scenes) ? project.scenes.scenes : [];
    if (!scenes.length) throw new Error('没有可导出的场景');
    const defaultScene = scenes.find((scene) => scene.id === project.scenes.defaultSceneId) ?? scenes[0];
    const resourceIds = new Map();
    const resources = [];
    const functions = {};
    const nativeResourceGroups = new Set();
    let nextResourceId = Math.max(1, Math.trunc(asFiniteNumber(resourceIdStart, RUNTIME_RESOURCE_ID_START)));

    function registerTransparentResource(key, task) {
      if (resourceIds.has(key)) return resourceIds.get(key);
      if (nextResourceId > 0xffff) throw new Error('导出贴图资源号已超出 Image(ID) 可用范围');
      const id = nextResourceId++;
      resourceIds.set(key, id);
      resources.push(Object.freeze({ id, fileName: `images/${id}.png`, transparent: true, ...task }));
      return id;
    }

    function nativeImageSource(image) {
      if (!image) return null;
      const rememberGroup = (candidate) => {
        const group = typeof candidate?.resourceGroup === 'string'
          ? candidate.resourceGroup
          : (typeof resolveNativeResourceGroup === 'function'
            ? resolveNativeResourceGroup(candidate?.resourceId ?? candidate?.name ?? candidate) : null);
        if (typeof group === 'string' && group.trim()) nativeResourceGroups.add(group.trim());
      };
      if (typeof image === 'string' && /^0x[0-9a-f]+$/iu.test(image)) {
        rememberGroup(image);
        return image;
      }
      if (typeof image === 'string' && typeof resolveNativeAddress === 'function') {
        const resolved = resolveNativeAddress(image);
        if (/^0x[0-9a-f]+$/iu.test(String(resolved ?? ''))) {
          rememberGroup(image);
          return String(resolved);
        }
      }
      if (typeof image === 'object' && image.source === 'native' && /^0x[0-9a-f]+$/iu.test(String(image.resourceId))) {
        rememberGroup(image);
        return String(image.resourceId);
      }
      if (typeof image === 'object' && /^0x[0-9a-f]+$/iu.test(String(image.address ?? ''))) {
        rememberGroup(image);
        return String(image.address);
      }
      // 工程历史中的旧按钮贴图仅保存 IMAGE_* 逻辑名；导出阶段由当前 DDImage 目录解析地址，
      // 防止把游戏原生贴图错误当作本地资源烘焙进 PNG。
      if (typeof image === 'object' && image.source === 'native' && typeof resolveNativeAddress === 'function') {
        const resolved = resolveNativeAddress(image.resourceId ?? image.name);
        if (/^0x[0-9a-f]+$/iu.test(String(resolved ?? ''))) {
          rememberGroup(image);
          return String(resolved);
        }
      }
      return null;
    }

    function imageSource(image, task) {
      const native = nativeImageSource(image);
      if (native) return native;
      const resourceId = registerTransparentResource(task.key, task);
      return `Image(${resourceId})`;
    }

    function compileActions(actions, scene) {
      const output = [];
      for (const action of Array.isArray(actions) ? actions : []) {
        if (!action?.type) continue;
        if (action.type === '设置场景') {
          const target = scenes.find((item) => item.id === action.sceneId);
          if (target) output.push(`SetScenes(${quoteRuntimeName(target.name)})`);
          continue;
        }
        if (action.type === '设置默认场景') {
          const target = scenes.find((item) => item.id === action.sceneId);
          if (target) output.push(`SetIntroMain(${quoteRuntimeName(target.name)})`);
          continue;
        }
        if (action.type === '设置变量') {
          const target = variableReference(project.variables, action.variable);
          if (target) output.push(`SetData(${target}, ${String(action.value ?? '0').trim() || '0'})`);
          continue;
        }
        if (action.type === '进入关卡') {
          const level = project?.levels?.levels?.find((item) => item.id === action.levelId);
          if (!level) continue; // 编辑器允许空目标；导出时不生成失效运行时动作。
          const callbackName = `LevelWin_${actionName(level.id)}`;
          const victoryActions = (level.victoryActions ?? []).map((entry) => {
            const target = variableReference(project.variables, entry.variable);
            return target ? `SetData(${target}, ${String(entry.value ?? '0').trim() || '0'})` : null;
          }).filter(Boolean);
          // 关卡特性预留：LeveL.<name>.Init 始终存在且初始为空，后续只在此处添加配置动作。
          if (victoryActions.length) functions[callbackName] = victoryActions;
          output.push(`PlayingHookMenu(${quoteRuntimeName(scene.name)})`);
          output.push(`WinHookMenu(${quoteRuntimeName(scene.name)}, ${victoryActions.length ? `Function(${callbackName})` : 'null'})`);
          output.push(`NewGame(${quoteRuntimeName(level.name)})`);
          continue;
        }
        // 弹出弹窗将在 MessageBox 导出阶段接入；此处绝不静默伪造运行时参数。
        if (action.type === '弹出弹窗') throw new Error('弹出弹窗动作尚未接入运行时导出');
      }
      return output;
    }

    const runtimeScenes = {};
    for (const scene of scenes) {
      const nodes = {};
      (scene.sceneState?.nodes ?? scene.nodes ?? []).forEach((node, index) => {
        // 为按钮本体和文字覆盖层预留同一图层段；普通节点仍保持整个场景的原有前后关系。
        const drawOrder = (index + 1) * 1000;
        if (node.type === '图片') {
          const source = imageSource(node.ddImage, {
            key: `image:${node.id}`,
            kind: node.shapeDefinition ? 'shape' : 'image',
            // 运行时 Image(ID) 没有制作器的布局宽高；PNG 本身必须先按节点逻辑尺寸生成，
            // 再交给 image 的 scale 参数继续缩放，才能与画布一致。
            width: Math.max(1, asFiniteNumber(node.width, 1)),
            height: Math.max(1, asFiniteNumber(node.height, 1)),
            nodeId: node.id, image: node.ddImage ?? null, shapeDefinition: node.shapeDefinition ?? null,
            image: node.ddImage ?? null,
          });
          nodes[node.id] = { image: [runtimeCondition(node.visibleCondition), source, drawOrder,
            [asFiniteNumber(node.x), asFiniteNumber(node.y)], [asFiniteNumber(node.scaleX, 1), asFiniteNumber(node.scaleY, 1)]] };
          return;
        }
        if (node.type === '文字') {
          const source = imageSource(null, {
            key: `text:${node.id}`,
            kind: 'text', nodeId: node.id, text: node.fontComponent ?? null,
            width: Math.max(1, asFiniteNumber(node.width, 1)), height: Math.max(1, asFiniteNumber(node.height, 1)),
          });
          nodes[node.id] = { image: [runtimeCondition(node.visibleCondition), source, drawOrder,
            [asFiniteNumber(node.x), asFiniteNumber(node.y)], [1, 1]] };
          return;
        }
        if (node.type === '按钮') {
          const component = node.buttonComponent;
          if (!component) return;
          const designWidth = Math.max(1, asFiniteNumber(component.baseWidth, node.width || 1));
          const designHeight = Math.max(1, asFiniteNumber(component.baseHeight, node.height || 1));
          const buttonScale = [
            Math.max(.01, asFiniteNumber(node.width, designWidth) / designWidth),
            Math.max(.01, asFiniteNumber(node.height, designHeight) / designHeight),
          ];
          // [DIY导出-按钮原生贴图] 按钮底图是游戏内 DDImage 时必须直接写地址。
          // 只有没有底图的纯文字按钮才把文字作为按钮自身透明贴图；绝不把原生底图烘焙进 PNG。
          const stateSource = (state) => {
            const image = component.images?.[state] ?? null;
            if (image) return imageSource(image, {
              key: `button:${node.id}:${state}`,
              kind: 'image', nodeId: node.id, image, width: designWidth, height: designHeight,
            });
            const text = component.texts?.[state] ?? component.texts?.default ?? null;
            return text ? textOnlyStateSource(state) : null;
          };
          const textOnlyStateSource = (state) => imageSource(null, {
            key: `button:text-only:${node.id}:${state}`,
            kind: 'text', nodeId: node.id, state, text: component.texts?.[state] ?? component.texts?.default ?? null,
            width: designWidth, height: designHeight,
          });
          const normal = stateSource('default');
          if (!normal) return;
          const hover = component.images?.hover || (!component.images?.default && component.texts?.hover) ? stateSource('hover') : null;
          const down = component.images?.pressed || (!component.images?.default && component.texts?.pressed) ? stateSource('pressed') : null;
          // [DIY修复-动作导出来源] 左侧按钮控件只保存贴图与子图层；点击动作属于
          // 已拖入画布的按钮节点。错误读取模板会导致 NewGame / Hook 动作全部丢失。
          const actions = compileActions(node.buttonActions ?? [], scene);
          const children = Array.isArray(component.children) ? component.children : [];
          const requestedBaseIndex = Number(component.baseLayerIndex);
          const baseIndex = Number.isInteger(requestedBaseIndex)
            ? Math.max(0, Math.min(children.length, requestedBaseIndex)) : 0;
          const layers = [...children];
          layers.splice(baseIndex, 0, { type: 'button-base' });

          // 绘制顺序与按钮编辑器一致：children 数组自底向上，主按钮插入 baseLayerIndex。
          const baseLayerOrder = drawOrder + baseIndex * 10;
          // ExtraDIYList 的稳定 button ABI 固定为 13 项；动作必须处于下标 11。
          // 不能沿用旧制作器的压缩数组，否则运行时会把坐标误读为禁用条件并丢弃整个节点。
          nodes[node.id] = { button: [
            runtimeCondition(node.visibleCondition), normal, hover,
            runtimeCondition(node.disabledCondition, 'false'), null,
            [asFiniteNumber(node.x), asFiniteNumber(node.y)], buttonScale,
            down, [asFiniteNumber(node.x), asFiniteNumber(node.y)], buttonScale,
            [asFiniteNumber(node.x), asFiniteNumber(node.y), designWidth * buttonScale[0], designHeight * buttonScale[1]],
            actions, baseLayerOrder,
          ] };
          layers.forEach((layer, layerIndex) => {
            const layerOrder = drawOrder + layerIndex * 10;
            if (layer.type === 'button-base') {
              // 有原生底图时，状态文字是独立的透明覆盖层；纯文字按钮已由 button 自身承载。
              if (!component.images?.default || !component.texts?.default) return;
              const textSource = imageSource(null, {
                key: `button:text:${node.id}`,
                kind: 'text', nodeId: node.id, state: 'default', text: component.texts.default,
                width: designWidth, height: designHeight,
              });
              nodes[`${node.id}__text`] = { image: [runtimeCondition(node.visibleCondition), textSource, layerOrder + 1,
                [asFiniteNumber(node.x), asFiniteNumber(node.y)], buttonScale] };
              return;
            }
            // 当前稳定运行时还没有禁用态子图层的独立绘制槽；不伪造错误图层，待禁用状态接口合并后接入。
            if (layer.disabledOnly) return;
            const relativeX = asFiniteNumber(node.x) + asFiniteNumber(layer.x) * buttonScale[0];
            const relativeY = asFiniteNumber(node.y) + asFiniteNumber(layer.y) * buttonScale[1];
            if (layer.type === '文字') {
              const textSource = imageSource(null, {
                key: `button:child-text:${node.id}:${layer.id}`,
                kind: 'text', nodeId: node.id, childId: layer.id, text: layer,
                width: Math.max(1, asFiniteNumber(layer.width, designWidth)), height: Math.max(1, asFiniteNumber(layer.height, designHeight)),
              });
              nodes[`${node.id}__${layer.id}`] = { image: [runtimeCondition(node.visibleCondition), textSource, layerOrder,
                [relativeX, relativeY], [buttonScale[0], buttonScale[1]]] };
              return;
            }
            if (!layer.image) return;
            const source = imageSource(layer.image, {
              key: `button:child-image:${node.id}:${layer.id}`,
              kind: 'image', nodeId: node.id, childId: layer.id, image: layer.image,
              width: Number(layer.width) > 0 ? Number(layer.width) : undefined,
              height: Number(layer.height) > 0 ? Number(layer.height) : undefined,
            });
            nodes[`${node.id}__${layer.id}`] = { image: [runtimeCondition(node.visibleCondition), source, layerOrder,
              [relativeX, relativeY], [buttonScale[0] * Math.max(.01, asFiniteNumber(layer.scaleX, 1)), buttonScale[1] * Math.max(.01, asFiniteNumber(layer.scaleY, 1))]] };
          });
        }
      });
      runtimeScenes[scene.name] = nodes;
    }

    const variables = exportVariables(project);
    const differenceBuilder = window.PvzBetaDIYMaker?.createNormalDiyDifferencePatches;
    if (typeof differenceBuilder !== 'function') throw new Error('默认 βdiy 差异模块未加载');
    const levelFiles = (project?.levels?.levels ?? []).map((level) => {
      const id = String(level.id);
      const name = String(level.name);
      // 新工程已在选择关卡时持久化紧凑差异；旧工程才退回本会话 File 计算一次。
      const patches = Array.isArray(level.diyPatches)
        ? level.diyPatches
        : (() => {
          const sourceBytes = levelDiyBytesById?.get?.(id);
          if (!sourceBytes) throw new Error(`关卡“${name}”缺少已保存的 βdiy 差异，请在关卡编辑中重新选择一次文件后保存工程`);
          return differenceBuilder(sourceBytes);
        })();
      return Object.freeze({ id, name, fileName: String(level.fileName ?? ''), patches });
    });
    // LeveL.Feature 直接遵循 ExtraDIYList/PvzBetaHook 的真实注册格式：先恢复 NormalDIY，
    // 再逐段覆盖差异。Init 继续预留给后续关卡特性配置，本阶段必须为空。
    const levels = Object.fromEntries(levelFiles.map((level) => [level.name, {
      Feature: { patches: level.patches },
      Init: [],
    }]));
    return Object.freeze({
      runtimeJson: Object.freeze({
        // ExtraDIYList 要求 config 为根首项；后续键顺序不影响 Intro 场景解析。
        config: variables.config,
        Save: variables.Save,
        Data: variables.Data,
        IntroMain: { InitScenes: defaultScene.name },
        Scenes: runtimeScenes,
        Function: functions,
        LeveL: levels,
        // 原生 DDImage 只写地址，实际贴图由 DLL 按资源组延迟加载；绝不导出游戏 PNG。
        NativeResourceGroups: [...nativeResourceGroups],
      }),
      resources: Object.freeze(resources),
      levels: Object.freeze(levelFiles),
    });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, {
    createRuntimeJsonExportPlan,
    RUNTIME_RESOURCE_ID_START,
  });
})();
