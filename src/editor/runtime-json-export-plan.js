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

  // [DIY导出-旧工程关卡编号兼容] registrationId 在新版工程中已持久化；
  // 读取旧工程时按关卡列表位置生成同样的 LeveL_%d，保证 NewGame 与 LeveL 键一致。
  function runtimeLevelRegistrationId(level, index) {
    const value = String(level?.registrationId ?? '').trim();
    return /^LeveL_[1-9]\d*$/u.test(value) ? value : `LeveL_${index + 1}`;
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

  // [DIY导出-Config 类型保留] ExtraDIYList 的配置页依靠 { type, value } 区分可编辑
  // string 与整行只读的 const。若直接导出字符串，const 会错误退化为“键 : 值”条目。
  function runtimeConfigValue(entry) {
    return {
      type: String(entry?.type ?? 'string'),
      value: runtimeVariableValue(entry),
      ...(typeof entry?.textColor === 'string' && /^0x[0-9a-f]{8}$/iu.test(entry.textColor) ? { textColor: entry.textColor } : {}),
      ...(typeof entry?.buttonColor === 'string' && /^0x[0-9a-f]{8}$/iu.test(entry.buttonColor) ? { buttonColor: entry.buttonColor } : {}),
    };
  }

  function exportVariables(snapshot) {
    const scopes = snapshot?.variables?.scopes ?? {};
    const save = Object.fromEntries((scopes.Save ?? []).map((entry) => [entry.name, [entry.type, runtimeVariableValue(entry)]]));
    const data = Object.fromEntries((scopes.Data ?? []).map((entry) => [entry.name, [entry.type, runtimeVariableValue(entry)]]));
    const config = Object.fromEntries((scopes.Config ?? []).map((entry) => [entry.name, runtimeConfigValue(entry)]));
    // config 必须作为根首项，供 ExtraDIYList 注册阶段创建独立配置文件。
    return { config, Save: save, Data: data };
  }

  function variableReference(variables, reference) {
    const scope = String(reference?.scope ?? '');
    const id = String(reference?.id ?? '');
    const entry = variables?.scopes?.[scope]?.find((item) => String(item?.id) === id);
    return entry ? `${scope}.${entry.name}` : null;
  }

  function isNativeAddress(value) {
    return /^0x[0-9a-f]+$/iu.test(String(value ?? ''));
  }

  // [DIY导出-原生贴图识别] 原生 DDImage 可能是地址、资源名或历史中的 native 对象；
  // 这里统一解析，供“强制烘焙贴图”的自动判定与实际导出共用，避免两套规则漂移。
  function resolveNativeImage(image, resolveNativeAddress) {
    if (!image) return null;
    if (typeof image === 'string' && isNativeAddress(image)) return { address: image, reference: image };
    if (typeof image === 'string' && typeof resolveNativeAddress === 'function') {
      const address = resolveNativeAddress(image);
      if (isNativeAddress(address)) return { address: String(address), reference: image };
    }
    if (typeof image === 'object' && image.source === 'native' && isNativeAddress(image.resourceId)) {
      return { address: String(image.resourceId), reference: image };
    }
    if (typeof image === 'object' && isNativeAddress(image.address)) {
      return { address: String(image.address), reference: image };
    }
    if (typeof image === 'object' && image.source === 'native' && typeof resolveNativeAddress === 'function') {
      const address = resolveNativeAddress(image.resourceId ?? image.name);
      if (isNativeAddress(address)) return { address: String(address), reference: image };
    }
    return null;
  }

  function isScaled(scaleX, scaleY) {
    return Math.abs(asFiniteNumber(scaleX, 1) - 1) > .0001 || Math.abs(asFiniteNumber(scaleY, 1) - 1) > .0001;
  }

  // [DIY导出-强制烘焙判定] 只要原生 DDImage 经制作器缩放，就不能继续交给运行时缩放；
  // 运行时原生图片的锚点与编辑器不同，会造成偏移。按钮的状态贴图与子贴图也必须检查。
  function shouldForceBakeNativeImages(snapshot, { resolveNativeAddress = null } = {}) {
    const scenes = Array.isArray(snapshot?.scenes?.scenes) ? snapshot.scenes.scenes : [];
    return scenes.some((scene) => (scene?.sceneState?.nodes ?? scene?.nodes ?? []).some((node) => {
      if (node?.type === '图片') return Boolean(resolveNativeImage(node.ddImage, resolveNativeAddress) && isScaled(node.scaleX, node.scaleY));
      if (node?.type !== '按钮' || !node.buttonComponent) return false;
      const component = node.buttonComponent;
      const designWidth = Math.max(1, asFiniteNumber(component.baseWidth, node.width || 1));
      const designHeight = Math.max(1, asFiniteNumber(component.baseHeight, node.height || 1));
      const buttonScaleX = Math.max(.01, asFiniteNumber(node.width, designWidth) / designWidth);
      const buttonScaleY = Math.max(.01, asFiniteNumber(node.height, designHeight) / designHeight);
      if (Object.values(component.images ?? {}).some((image) => resolveNativeImage(image, resolveNativeAddress) && isScaled(buttonScaleX, buttonScaleY))) return true;
      return (component.children ?? []).some((child) => child?.image
        && resolveNativeImage(child.image, resolveNativeAddress)
        && isScaled(buttonScaleX * Math.max(.01, asFiniteNumber(child.scaleX, 1)), buttonScaleY * Math.max(.01, asFiniteNumber(child.scaleY, 1))));
    }));
  }

  // 用稳定的“生成任务键”分配资源号，保证同一次导出内的 Image(ID) 引用一致。
  function createRuntimeJsonExportPlan(snapshot, {
    resourceIdStart = RUNTIME_RESOURCE_ID_START,
    levelDiyBytesById = new Map(),
    resolveNativeAddress = null,
    resolveNativeResourceGroup = null,
    forceBakeNativeImages = false,
  } = {}) {
    const project = structuredClone(snapshot ?? {});
    const scenes = Array.isArray(project?.scenes?.scenes) ? project.scenes.scenes : [];
    if (!scenes.length) throw new Error('没有可导出的场景');
    const defaultScene = scenes.find((scene) => scene.id === project.scenes.defaultSceneId) ?? scenes[0];
    const resourceIds = new Map();
    const resources = [];
    const functions = {};
    const nativeResourceGroups = new Set();
    // [DIY导出-弹窗索引] 弹窗只在编辑器会话快照中保存；导出时按 ID 解析为 MessageBox，
    // 不额外发明运行时 Popups 键，确保 ExtraDIYList 只消费已有的 Function 与动作字符串。
    const popupById = new Map((project?.popups?.popups ?? []).map((popup) => [String(popup?.id ?? ''), popup]));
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
      const native = resolveNativeImage(image, resolveNativeAddress);
      if (!native) return null;
      const rememberGroup = (candidate) => {
        const group = typeof candidate?.resourceGroup === 'string'
          ? candidate.resourceGroup
          : (typeof resolveNativeResourceGroup === 'function'
            ? resolveNativeResourceGroup(candidate?.resourceId ?? candidate?.name ?? candidate) : null);
        if (typeof group === 'string' && group.trim()) nativeResourceGroups.add(group.trim());
      };
      rememberGroup(native.reference);
      return native.address;
    }

    function imageSource(image, task, { bakeScaleX = 1, bakeScaleY = 1 } = {}) {
      const native = resolveNativeImage(image, resolveNativeAddress);
      const shouldBake = !native || forceBakeNativeImages;
      if (native && !shouldBake) return { source: nativeImageSource(image), baked: false };
      // 所有导出为 Image(ID) 的缩放贴图都在 PNG 尺寸中落实缩放，运行时只按 1:1 绘制。
      // 这同时覆盖自定义贴图与勾选后的原生贴图，避免运行时锚点造成坐标偏移。
      const resourceId = registerTransparentResource(task.key, {
        ...task,
        bakeScaleX: Math.max(.01, asFiniteNumber(bakeScaleX, 1)),
        bakeScaleY: Math.max(.01, asFiniteNumber(bakeScaleY, 1)),
      });
      return { source: `Image(${resourceId})`, baked: true };
    }

    // [DIY导出-弹窗回调] 每个“场景 + 弹窗 + 按钮”使用独立 Function，保证同一弹窗从不同场景
    // 发起后，“进入关卡”的 PlayingHookMenu / WinHookMenu 仍能回到正确场景。
    function compilePopupCallback(popup, slot, scene) {
      const actions = Array.isArray(popup?.[slot]?.actions) ? popup[slot].actions : [];
      if (!actions.length) return 'null';
      const callbackName = `Popup_${actionName(scene?.id)}_${actionName(popup.id)}_${slot}`;
      if (Object.hasOwn(functions, callbackName)) return `Function(${callbackName})`;
      // 先登记空函数以允许弹窗回调互相引用；完成后再替换为实际动作数组。
      functions[callbackName] = [];
      functions[callbackName] = compileActions(actions, scene);
      return `Function(${callbackName})`;
    }

    function compilePopupMessageBox(popup, scene) {
      const mode = Number(popup?.mode) === 1 ? 1 : 0;
      const title = quoteRuntimeName(popup?.title ?? '');
      const text = quoteRuntimeName(popup?.text ?? '');
      if (mode === 0) {
        const left = quoteRuntimeName(popup?.single?.label ?? '');
        return `MessageBox(0, ${title}, ${text}, ${left}, "", ${compilePopupCallback(popup, 'single', scene)}, null)`;
      }
      const left = quoteRuntimeName(popup?.left?.label ?? '');
      const right = quoteRuntimeName(popup?.right?.label ?? '');
      return `MessageBox(1, ${title}, ${text}, ${left}, ${right}, ${compilePopupCallback(popup, 'left', scene)}, ${compilePopupCallback(popup, 'right', scene)})`;
    }

    function compileActions(actions, scene) {
      const actionTypes = (Array.isArray(actions) ? actions : []).map((action) => action?.type);
      // [DIY弹窗动作互斥-导出兜底] 旧工程或被手工修改的会话数据不能绕过编辑器限制，
      // 因为 MessageBox 与场景跳转/开局的执行时机互相冲突。
      if (actionTypes.includes('弹出弹窗')
        && (actionTypes.includes('设置场景') || actionTypes.includes('设置默认场景') || actionTypes.includes('进入关卡'))) {
        throw new Error('弹出弹窗不能与设置场景或进入关卡同时使用');
      }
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
          const levelIndex = (project?.levels?.levels ?? []).findIndex((item) => item.id === action.levelId);
          const level = levelIndex < 0 ? null : project.levels.levels[levelIndex];
          if (!level) continue; // 编辑器允许空目标；导出时不生成失效运行时动作。
          const callbackName = `LevelWin_${actionName(level.id)}`;
          const victoryActions = (level.victoryActions ?? []).map((entry) => {
            const target = variableReference(project.variables, entry.variable);
            return target ? `SetData(${target}, ${String(entry.value ?? '0').trim() || '0'})` : null;
          }).filter(Boolean);
          // 关卡特性预留：LeveL.<registrationId>.Init 始终存在且初始为空，后续只在此处添加配置动作。
          if (victoryActions.length) functions[callbackName] = victoryActions;
          output.push(`PlayingHookMenu(${quoteRuntimeName(scene.name)})`);
          output.push(`WinHookMenu(${quoteRuntimeName(scene.name)}, ${victoryActions.length ? `Function(${callbackName})` : 'null'})`);
          // 运行时使用固定登记号，不让关卡显示名改动影响已存在的存档与 Hook 注册。
          output.push(`NewGame(${quoteRuntimeName(runtimeLevelRegistrationId(level, levelIndex))})`);
          continue;
        }
        if (action.type === '弹出弹窗') {
          const popup = popupById.get(String(action.popupId ?? ''));
          if (!popup) throw new Error('弹出弹窗动作引用的弹窗不存在');
          output.push(compilePopupMessageBox(popup, scene));
        }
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
          const nodeScale = [asFiniteNumber(node.scaleX, 1), asFiniteNumber(node.scaleY, 1)];
          const image = imageSource(node.ddImage, {
            key: `image:${node.id}`,
            kind: node.shapeDefinition ? 'shape' : 'image',
            // Image(ID) 的尺寸在导出时烘焙；不要再由运行时作第二次缩放。
            width: Math.max(1, asFiniteNumber(node.width, 1)),
            height: Math.max(1, asFiniteNumber(node.height, 1)),
            nodeId: node.id, image: node.ddImage ?? null, shapeDefinition: node.shapeDefinition ?? null,
          }, { bakeScaleX: nodeScale[0], bakeScaleY: nodeScale[1] });
          nodes[node.id] = { image: [runtimeCondition(node.visibleCondition), image.source, drawOrder,
            [asFiniteNumber(node.x), asFiniteNumber(node.y)], image.baked ? [1, 1] : nodeScale] };
          return;
        }
        if (node.type === '文字') {
          const source = imageSource(null, {
            key: `text:${node.id}`,
            kind: 'text', nodeId: node.id, text: node.fontComponent ?? null,
            width: Math.max(1, asFiniteNumber(node.width, 1)), height: Math.max(1, asFiniteNumber(node.height, 1)),
          });
          nodes[node.id] = { image: [runtimeCondition(node.visibleCondition), source.source, drawOrder,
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
          // [DIY导出-按钮贴图烘焙] 常规原生底图仍可写地址；勾选“强制烘焙贴图”后，
          // 状态贴图会转为 Image(ID)，并把按钮尺寸缩放收进实际 PNG。
          const stateSource = (state) => {
            const image = component.images?.[state] ?? null;
            if (image) return imageSource(image, {
              key: `button:${node.id}:${state}`,
              kind: 'image', nodeId: node.id, image, width: designWidth, height: designHeight,
            }, { bakeScaleX: buttonScale[0], bakeScaleY: buttonScale[1] });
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
          // [DIY修复-按钮禁用态导出] ExtraDIYList 的 button ABI 下标 4 是禁用贴图。
          // 之前误固定写 null，导致禁用条件即使成立也只能回退普通贴图。
          const disabled = component.images?.disabled || (!component.images?.default && component.texts?.disabled) ? stateSource('disabled') : null;
          const down = component.images?.pressed || (!component.images?.default && component.texts?.pressed) ? stateSource('pressed') : null;
          const runtimeButtonScale = normal.baked ? [1, 1] : buttonScale;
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
            runtimeCondition(node.visibleCondition), normal.source, hover?.source ?? null,
            runtimeCondition(node.disabledCondition, 'false'), disabled?.source ?? null,
            [asFiniteNumber(node.x), asFiniteNumber(node.y)], runtimeButtonScale,
            down?.source ?? null, [asFiniteNumber(node.x), asFiniteNumber(node.y)], runtimeButtonScale,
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
              nodes[`${node.id}__text`] = { image: [runtimeCondition(node.visibleCondition), textSource.source, layerOrder + 1,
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
              nodes[`${node.id}__${layer.id}`] = { image: [runtimeCondition(node.visibleCondition), textSource.source, layerOrder,
                [relativeX, relativeY], [buttonScale[0], buttonScale[1]]] };
              return;
            }
            if (!layer.image) return;
            const layerScale = [
              buttonScale[0] * Math.max(.01, asFiniteNumber(layer.scaleX, 1)),
              buttonScale[1] * Math.max(.01, asFiniteNumber(layer.scaleY, 1)),
            ];
            const source = imageSource(layer.image, {
              key: `button:child-image:${node.id}:${layer.id}`,
              kind: 'image', nodeId: node.id, childId: layer.id, image: layer.image,
              width: Number(layer.width) > 0 ? Number(layer.width) : undefined,
              height: Number(layer.height) > 0 ? Number(layer.height) : undefined,
            }, { bakeScaleX: layerScale[0], bakeScaleY: layerScale[1] });
            nodes[`${node.id}__${layer.id}`] = { image: [runtimeCondition(node.visibleCondition), source.source, layerOrder,
              [relativeX, relativeY], source.baked ? [1, 1] : layerScale] };
          });
        }
      });
      runtimeScenes[scene.name] = nodes;
    }

    const variables = exportVariables(project);
    const differenceBuilder = window.PvzBetaDIYMaker?.createNormalDiyDifferencePatches;
    if (typeof differenceBuilder !== 'function') throw new Error('默认 βdiy 差异模块未加载');
    const levelFiles = (project?.levels?.levels ?? []).map((level, index) => {
      const id = String(level.id);
      const name = String(level.name);
      const registrationId = runtimeLevelRegistrationId(level, index);
      // 新工程已在选择关卡时持久化紧凑差异；旧工程才退回本会话 File 计算一次。
      const patches = Array.isArray(level.diyPatches)
        ? level.diyPatches
        : (() => {
          const sourceBytes = levelDiyBytesById?.get?.(id);
          if (!sourceBytes) throw new Error(`关卡“${name}”缺少已保存的 βdiy 差异，请在关卡编辑中重新选择一次文件后保存工程`);
          return differenceBuilder(sourceBytes);
        })();
      return Object.freeze({ id, name, registrationId, fileName: String(level.fileName ?? ''), patches });
    });
    // LeveL.Feature 直接遵循 ExtraDIYList/PvzBetaHook 的真实注册格式：先恢复 NormalDIY，
    // 再逐段覆盖差异。Init 继续预留给后续关卡特性配置，本阶段必须为空。
    const levels = Object.fromEntries(levelFiles.map((level) => [level.registrationId, {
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
    shouldForceBakeNativeImages,
    RUNTIME_RESOURCE_ID_START,
  });
})();
