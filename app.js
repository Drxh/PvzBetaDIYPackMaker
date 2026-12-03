// [DIY约束-属性栏按钮编辑入口] 右侧属性标题的“✎”只用于编辑已放置的“按钮”节点来源控件。
// 贴图和文字节点没有此入口；它们的资源/样式编辑各自走对应面板。后续修改属性栏时不得把该按钮显示给非按钮节点。
const {
  resolveButtonDesignSize,
  buttonDisplayScale,
  resizeButtonChildImageScale,
  getButtonLayerRenderOrder,
  ddImageCatalog,
  findDDImage,
  listImageResources,
  loadBoundResources,
  loadPreviewForDDImage,
  loadPreviewForResource,
  loadSavedResourceBinding,
  saveResourceBinding,
  listRecentProjects,
  saveRecentProject,
  resolveRecentProject,
  removeRecentProject,
  createCustomAssetLibrary,
  createShapeAssetLibrary,
  createCustomFontLibrary,
  createButtonComponentLibrary,
  createButtonChildLayerManager,
  createVariableLibrary,
  createVariablePanelController,
  createLevelPanelController,
  createConditionEditorController,
  createFontComponentLibrary,
  createTextComponentPreview,
  readSystemFontFamilies,
  createProjectFontResolver,
  createSystemFontStartupController,
  FALLBACK_FONTS,
  createSceneState,
  // [DIY新增-图层树状态模块] 独立文件夹树模型工厂。
  createLayerTreeState,
  // [DIY新增-Scenes 场景管理模块] 独立场景列表、命名校验和切换工厂。
  createSceneManagerState,
  // [DIY新增-Scenes 可测试交互控制器] 单独处理弹层与行内按钮事件。
  createSceneMenuController,
  // [DIY新增-工程历史状态模块] 独立管理工程快照、撤回/重做和历史记录游标。
  createProjectHistory,
  createProjectHistoryEventController,
  resolveHistoryShortcut,
  PROJECT_FILE_EXTENSION,
  ensureProjectFileName,
  normalizeProjectInfo,
  buildProjectDocument,
  inspectProjectFile,
  readProjectFile,
  hydrateCustomResourceUrls,
  hydrateProjectResourceUrls,
  downloadProjectDocument,
  writeProjectDocument,
  // [DIY修复-工程历史模块接入] 历史恢复与资源局部刷新模块已由 index.html 先行加载，主脚本必须显式取得导出。
  restoreProjectHistoryState,
  createProjectHistoryResourceRefresh,
  createCanvasPreferences,
  createControlAlignmentSnapper,
  matchesPinyinResourceSearch,
  testDllScene,
  // [DIY导出-资源包] 运行时 JSON、透明 PNG 与 ZIP 各自独立，当前阶段不生成 DLL。
  createRuntimeJsonExportPlan,
  shouldForceBakeNativeImages,
  createRuntimeTransparentRasterizer,
  buildRuntimePackageZip,
  patchNewDiyDllTemplate,
  // [DIY新增-DLL 导出配置] 导出窗口与图标压缩逻辑独立于现有资源包导出流程。
  createDllExportMenuController,
  ensureDllExportPackageIdentifier,
  parseDllExportPackageIdentifier,
  makeDllExportPackageIdentifier,
  createProjectHomeController,
  // [DIY新增-弹窗页签] 控制器由独立脚本提前挂载；必须在主脚本解构，避免页面加载时引用未定义。
  createPopupPanelController,
} = window.PvzBetaDIYMaker;

const elements = {
  // [DIY新增-按钮编辑弹窗] 获取按钮编辑器弹窗；后续编辑项统一挂载在该容器中。
  buttonEditorDialog: document.querySelector('#buttonEditorDialog'),
  // [DIY新增-按钮控件制作器] 获取系统文件选择器、控件名称、创建按钮和提示区。
  buttonResourcePickerDialog: document.querySelector('#buttonResourcePickerDialog'),
  buttonResourcePickerState: document.querySelector('#buttonResourcePickerState'),
  buttonResourcePickerSearch: document.querySelector('#buttonResourcePickerSearch'),
  buttonResourcePickerList: document.querySelector('#buttonResourcePickerList'),
  buttonEditorTitle: document.querySelector('#buttonEditorTitle'),
  buttonComponentName: document.querySelector('#buttonComponentName'),
  buttonComponentMessage: document.querySelector('#buttonComponentMessage'),
  createButtonComponent: document.querySelector('#createButtonComponent'),
  buttonChildManager: document.querySelector('#buttonChildManager'),
  buttonChildLayers: document.querySelector('#buttonChildLayers'),
  buttonChildImageEditor: document.querySelector('#buttonChildImageEditor'),
  buttonChildImageTitle: document.querySelector('#buttonChildImageTitle'),
  buttonChildImagePreview: document.querySelector('#buttonChildImagePreview'),
  buttonChildImageFileName: document.querySelector('#buttonChildImageFileName'),
  clearButtonChildImage: document.querySelector('#clearButtonChildImage'),
  pickButtonChildImage: document.querySelector('#pickButtonChildImage'),
  buttonChildDisabledOnly: document.querySelector('#buttonChildDisabledOnly'),
  buttonChildHighlight: document.querySelector('#buttonChildHighlight'),
  buttonChildX: document.querySelector('#buttonChildX'),
  buttonChildY: document.querySelector('#buttonChildY'),
  buttonChildScaleX: document.querySelector('#buttonChildScaleX'),
  buttonChildScaleY: document.querySelector('#buttonChildScaleY'),
  buttonChildLockAspect: document.querySelector('#buttonChildLockAspect'),
  buttonChildTextEditor: document.querySelector('#buttonChildTextEditor'),
  buttonChildTextTitle: document.querySelector('#buttonChildTextTitle'),
  buttonChildTextName: document.querySelector('#buttonChildTextName'),
  buttonChildTextContent: document.querySelector('#buttonChildTextContent'),
  buttonChildTextFontFamily: document.querySelector('#buttonChildTextFontFamily'),
  buttonChildLoadCustomFont: document.querySelector('#buttonChildLoadCustomFont'),
  buttonChildReadSystemFonts: document.querySelector('#buttonChildReadSystemFonts'),
  buttonChildTextFontSize: document.querySelector('#buttonChildTextFontSize'),
  buttonChildTextFontWeight: document.querySelector('#buttonChildTextFontWeight'),
  buttonChildTextItalic: document.querySelector('#buttonChildTextItalic'),
  buttonChildTextAlign: document.querySelector('#buttonChildTextAlign'),
  buttonChildTextVerticalAlign: document.querySelector('#buttonChildTextVerticalAlign'),
  buttonChildTextColor: document.querySelector('#buttonChildTextColor'),
  buttonChildTextStrokeEnabled: document.querySelector('#buttonChildTextStrokeEnabled'),
  buttonChildTextStrokeColor: document.querySelector('#buttonChildTextStrokeColor'),
  buttonChildTextStrokeWidth: document.querySelector('#buttonChildTextStrokeWidth'),
  buttonChildTextStrokeFields: document.querySelector('#buttonChildTextStrokeFields'),
  buttonChildTextShadowEnabled: document.querySelector('#buttonChildTextShadowEnabled'),
  buttonChildTextShadowColor: document.querySelector('#buttonChildTextShadowColor'),
  buttonChildTextShadowX: document.querySelector('#buttonChildTextShadowX'),
  buttonChildTextShadowY: document.querySelector('#buttonChildTextShadowY'),
  buttonChildTextShadowBlur: document.querySelector('#buttonChildTextShadowBlur'),
  buttonChildTextShadowFields: document.querySelector('#buttonChildTextShadowFields'),
  buttonChildTextDisabledOnly: document.querySelector('#buttonChildTextDisabledOnly'),
  buttonChildTextX: document.querySelector('#buttonChildTextX'),
  buttonChildTextY: document.querySelector('#buttonChildTextY'),
  buttonChildTextWidth: document.querySelector('#buttonChildTextWidth'),
  buttonChildTextHeight: document.querySelector('#buttonChildTextHeight'),
  textEditorDialog: document.querySelector('#textEditorDialog'),
  textEditorTitle: document.querySelector('#textEditorTitle'),
  textComponentName: document.querySelector('#textComponentName'),
  textComponentContent: document.querySelector('#textComponentContent'),
  textFontFamily: document.querySelector('#textFontFamily'),
  nodeFontFamily: document.querySelector('#nodeFontFamily'),
  nodeFontSource: document.querySelector('#nodeFontSource'),
  nodeTextStyleProperties: document.querySelector('#nodeTextStyleProperties'), nodeTextContent: document.querySelector('#nodeTextContent'), nodeTextSize: document.querySelector('#nodeTextSize'), nodeTextWeight: document.querySelector('#nodeTextWeight'), nodeTextItalic: document.querySelector('#nodeTextItalic'), nodeTextAlign: document.querySelector('#nodeTextAlign'), nodeTextVerticalAlign: document.querySelector('#nodeTextVerticalAlign'), nodeTextColor: document.querySelector('#nodeTextColor'), nodeTextStrokeEnabled: document.querySelector('#nodeTextStrokeEnabled'), nodeTextStrokeFields: document.querySelector('#nodeTextStrokeFields'), nodeTextStrokeColor: document.querySelector('#nodeTextStrokeColor'), nodeTextStrokeWidth: document.querySelector('#nodeTextStrokeWidth'), nodeTextShadowEnabled: document.querySelector('#nodeTextShadowEnabled'), nodeTextShadowFields: document.querySelector('#nodeTextShadowFields'), nodeTextShadowColor: document.querySelector('#nodeTextShadowColor'), nodeTextShadowX: document.querySelector('#nodeTextShadowX'), nodeTextShadowY: document.querySelector('#nodeTextShadowY'), nodeTextShadowBlur: document.querySelector('#nodeTextShadowBlur'),
  nodeLoadCustomFont: document.querySelector('#nodeLoadCustomFont'),
  nodeReadSystemFonts: document.querySelector('#nodeReadSystemFonts'),
  textFontSize: document.querySelector('#textFontSize'),
  textFontWeight: document.querySelector('#textFontWeight'),
  textFontItalic: document.querySelector('#textFontItalic'),
  textAlign: document.querySelector('#textAlign'),
  textVerticalAlign: document.querySelector('#textVerticalAlign'),
  textColor: document.querySelector('#textColor'),
  textStrokeEnabled: document.querySelector('#textStrokeEnabled'),
  textStrokeColor: document.querySelector('#textStrokeColor'),
  textStrokeWidth: document.querySelector('#textStrokeWidth'),
  textStrokeFields: document.querySelector('#textStrokeFields'),
  textShadowEnabled: document.querySelector('#textShadowEnabled'),
  textShadowColor: document.querySelector('#textShadowColor'),
  textShadowX: document.querySelector('#textShadowX'),
  textShadowY: document.querySelector('#textShadowY'),
  textShadowBlur: document.querySelector('#textShadowBlur'),
  textShadowFields: document.querySelector('#textShadowFields'),
  textPreviewValue: document.querySelector('#textPreviewValue'),
  buttonTextFormatFollow: document.querySelector('#buttonTextFormatFollow'),
  buttonTextFormatFollowButtons: document.querySelector('#buttonTextFormatFollowButtons'),
  readSystemFonts: document.querySelector('#readSystemFonts'),
  loadCustomFont: document.querySelector('#loadCustomFont'),
  // [DIY停用-普通用户字体目录导入入口] 对应按钮已从字体控件 UI 隐藏；目录选择器仍供工程缺失字体修复流程使用。
  // loadCustomFontDirectory: document.querySelector('#loadCustomFontDirectory'),
  customFontInput: document.querySelector('#customFontInput'),
  customFontDirectoryInput: document.querySelector('#customFontDirectoryInput'),
  projectFontFileInput: document.querySelector('#projectFontFileInput'),
  // [DIY新增-页面启动系统字体读取] 每次打开网页先完成一次字体目录读取尝试，再进入编辑器。
  systemFontStartupDialog: document.querySelector('#systemFontStartupDialog'),
  readSystemFontsOnStartup: document.querySelector('#readSystemFontsOnStartup'),
  systemFontStartupStatus: document.querySelector('#systemFontStartupStatus'),
  createFontComponent: document.querySelector('#createFontComponent'),
  assetSearch: document.querySelector('#assetSearch'),
  assetSearchBox: document.querySelector('#assetSearchBox'),
  assetList: document.querySelector('#assetList'),
  createLevelEntry: document.querySelector('#createLevelEntry'),
  levelList: document.querySelector('#levelList'),
  levelPanelEmpty: document.querySelector('#levelPanelEmpty'),
  // [DIY新增-弹窗页签] 弹窗编辑器仅由独立控制器维护；app 只负责历史与动作编辑会话协调。
  popupPanel: document.querySelector('#popupPanel'),
  createPopupEntry: document.querySelector('#createPopupEntry'),
  popupList: document.querySelector('#popupList'),
  popupPanelEmpty: document.querySelector('#popupPanelEmpty'),
  popupEditorDialog: document.querySelector('#popupEditorDialog'),
  popupEditorTitle: document.querySelector('#popupEditorTitle'),
  popupEditorError: document.querySelector('#popupEditorError'),
  popupName: document.querySelector('#popupName'),
  popupTitle: document.querySelector('#popupTitle'),
  popupTitleCount: document.querySelector('#popupTitleCount'),
  popupText: document.querySelector('#popupText'),
  popupModeSelect: document.querySelector('#popupModeSelect'),
  popupSingleConfig: document.querySelector('#popupSingleConfig'),
  popupDoubleConfig: document.querySelector('#popupDoubleConfig'),
  popupSingleLabel: document.querySelector('#popupSingleLabel'),
  popupSingleLabelCount: document.querySelector('#popupSingleLabelCount'),
  popupLeftLabel: document.querySelector('#popupLeftLabel'),
  popupLeftLabelCount: document.querySelector('#popupLeftLabelCount'),
  popupRightLabel: document.querySelector('#popupRightLabel'),
  popupRightLabelCount: document.querySelector('#popupRightLabelCount'),
  savePopupEditor: document.querySelector('#savePopupEditor'),
  levelCreateDialog: document.querySelector('#levelCreateDialog'),
  closeLevelCreate: document.querySelector('#closeLevelCreate'),
  cancelLevelCreate: document.querySelector('#cancelLevelCreate'),
  levelFileDrop: document.querySelector('#levelFileDrop'),
  chooseLevelFile: document.querySelector('#chooseLevelFile'),
  levelFileInput: document.querySelector('#levelFileInput'),
  levelFileStatus: document.querySelector('#levelFileStatus'),
  confirmLevelFile: document.querySelector('#confirmLevelFile'),
  levelCreateRegistrationId: document.querySelector('#levelCreateRegistrationId'),
  toggleLevelCreateRegistrationLock: document.querySelector('#toggleLevelCreateRegistrationLock'),
  levelCreateRegistrationWarning: document.querySelector('#levelCreateRegistrationWarning'),
  levelCreateRegistrationError: document.querySelector('#levelCreateRegistrationError'),
  levelEditDialog: document.querySelector('#levelEditDialog'),
  levelEditTitle: document.querySelector('#levelEditTitle'),
  levelEditName: document.querySelector('#levelEditName'),
  levelEditCurrentFile: document.querySelector('#levelEditCurrentFile'),
  levelEditRegistrationId: document.querySelector('#levelEditRegistrationId'),
  toggleLevelEditRegistrationLock: document.querySelector('#toggleLevelEditRegistrationLock'),
  levelEditRegistrationWarning: document.querySelector('#levelEditRegistrationWarning'),
  levelEditRegistrationError: document.querySelector('#levelEditRegistrationError'),
  addLevelVictoryAction: document.querySelector('#addLevelVictoryAction'),
  addNewLevelVictoryAction: document.querySelector('#addNewLevelVictoryAction'),
  levelEditVictoryActionList: document.querySelector('#levelEditVictoryActionList'),
  levelCreateVictoryActionList: document.querySelector('#levelCreateVictoryActionList'),
  closeLevelEdit: document.querySelector('#closeLevelEdit'),
  cancelLevelEdit: document.querySelector('#cancelLevelEdit'),
  chooseLevelReplacement: document.querySelector('#chooseLevelReplacement'),
  levelReplacementFileInput: document.querySelector('#levelReplacementFileInput'),
  levelReplacementStatus: document.querySelector('#levelReplacementStatus'),
  confirmLevelReplacement: document.querySelector('#confirmLevelReplacement'),
  variableEditorDialog: document.querySelector('#variableEditorDialog'),
  variableEditorTitle: document.querySelector('#variableEditorTitle'),
  variableEditorScope: document.querySelector('#variableEditorScope'),
  variableEditorName: document.querySelector('#variableEditorName'),
  toggleVariableEditorBatch: document.querySelector('#toggleVariableEditorBatch'),
  variableEditorBatchField: document.querySelector('#variableEditorBatchField'),
  variableEditorBatchCount: document.querySelector('#variableEditorBatchCount'),
  variableEditorType: document.querySelector('#variableEditorType'),
  variableEditorNumber: document.querySelector('#variableEditorNumber'),
  variableEditorBoolField: document.querySelector('#variableEditorBoolField'),
  variableEditorBoolean: document.querySelector('#variableEditorBoolean'),
  variableEditorBoolText: document.querySelector('#variableEditorBoolText'),
  variableEditorValue: document.querySelector('#variableEditorValue'),
  variableEditorConfigColors: document.querySelector('#variableEditorConfigColors'),
  variableEditorUseTextColor: document.querySelector('#variableEditorUseTextColor'),
  variableEditorTextColor: document.querySelector('#variableEditorTextColor'),
  variableEditorUseButtonColor: document.querySelector('#variableEditorUseButtonColor'),
  variableEditorButtonColor: document.querySelector('#variableEditorButtonColor'),
  variableEditorMessage: document.querySelector('#variableEditorMessage'),
  saveVariableEditor: document.querySelector('#saveVariableEditor'),
  // [DIY新增-工程历史页签] 右侧上半区域属性/历史切换与历史列表容器。
  inspectorPropertiesTab: document.querySelector('#inspectorPropertiesTab'),
  inspectorHistoryTab: document.querySelector('#inspectorHistoryTab'),
  propertyEditorContent: document.querySelector('#propertyEditorContent'),
  projectHistoryContent: document.querySelector('#projectHistoryContent'),
  projectHistoryList: document.querySelector('#projectHistoryList'),
  workspace: document.querySelector('.workspace'),
  canvasToolbar: document.querySelector('.canvas-toolbar'),
  // [DIY调整-合并式场景选择器] 场景名称、场景列表和管理操作共用一个下拉面板，无独立 ⋯ 按钮。
  sceneSelect: document.querySelector('#sceneSelect'),
  sceneDropdown: document.querySelector('#sceneDropdown'),
  // [DIY新增-Scenes 显式菜单元素] 使用独立触发按钮和隐藏面板替代 details。
  sceneMenuTrigger: document.querySelector('#sceneMenuTrigger'),
  sceneMenuPanel: document.querySelector('#sceneMenuPanel'),
  sceneManagementList: document.querySelector('#sceneManagementList'),
  // [DIY新增-场景列表分页及容量提示] 页码与操作按钮由图层之外的 Scenes 菜单独立控制。
  scenePagePrev: document.querySelector('#scenePagePrev'),
  scenePageNext: document.querySelector('#scenePageNext'),
  scenePageIndicator: document.querySelector('#scenePageIndicator'),
  sceneCreateEntry: document.querySelector('#sceneCreateEntry'),
  sceneLimitNotice: document.querySelector('#sceneLimitNotice'),
  // [DIY新增-场景重命名弹窗] 独立管理目标场景 ID、名称输入与校验提示。
  sceneRenameDialog: document.querySelector('#sceneRenameDialog'),
  sceneRenameForm: document.querySelector('#sceneRenameForm'),
  sceneRenameName: document.querySelector('#sceneRenameName'),
  sceneRenameError: document.querySelector('#sceneRenameError'),
  closeSceneRename: document.querySelector('#closeSceneRename'),
  cancelSceneRename: document.querySelector('#cancelSceneRename'),
  confirmSceneRename: document.querySelector('#confirmSceneRename'),
  // [DIY新增-Scenes 新建弹窗] 场景名称、批量选项、数量和错误提示。
  sceneCreateDialog: document.querySelector('#sceneCreateDialog'),
  sceneCreateForm: document.querySelector('#sceneCreateForm'),
  sceneCreateName: document.querySelector('#sceneCreateName'),
  sceneCreateBatch: document.querySelector('#sceneCreateBatch'),
  sceneCreateCountField: document.querySelector('#sceneCreateCountField'),
  sceneCreateCount: document.querySelector('#sceneCreateCount'),
  sceneCreateError: document.querySelector('#sceneCreateError'),
  closeSceneCreate: document.querySelector('#closeSceneCreate'),
  cancelSceneCreate: document.querySelector('#cancelSceneCreate'),
  confirmSceneCreate: document.querySelector('#confirmSceneCreate'),
  gridMenu: document.querySelector('#gridMenu'),
  snapMenu: document.querySelector('#snapMenu'),
  gridSelect: document.querySelector('#gridSelect'),
  gridOpacity: document.querySelector('#gridOpacity'),
  gridOpacityValue: document.querySelector('#gridOpacityValue'),
  gridInFront: document.querySelector('#gridInFront'),
  snapGridEnabled: document.querySelector('#snapGridEnabled'),
  snapControlsEnabled: document.querySelector('#snapControlsEnabled'),
  assetSectionTitle: document.querySelector('#assetSectionTitle'),
  levelPanel: document.querySelector('#levelPanel'),
  layerList: document.querySelector('#layerList'),
  // [DIY新增-图层文件夹创建入口] 图层标题栏的新建文件夹按钮。
  addLayerFolder: document.querySelector('#addLayerFolder'),
  sceneCards: document.querySelector('#sceneCards'),
  sceneFrame: document.querySelector('.scene-frame'),
  alignmentGuides: document.querySelector('#alignmentGuides'),
  alignmentGuideX: document.querySelector('#alignmentGuideX'),
  alignmentGuideY: document.querySelector('#alignmentGuideY'),
  selectedName: document.querySelector('#selectedName'),
  selectedType: document.querySelector('#selectedType'),
  nodeBasicProperties: document.querySelector('#nodeBasicProperties'),
  nodeGeometryProperties: document.querySelector('#nodeGeometryProperties'),
  editSelectedButton: document.querySelector('#editSelectedButton'),
  nodeLockToggle: document.querySelector('#nodeLockToggle'),
  nodeName: document.querySelector('#nodeName'),
  positionX: document.querySelector('#positionX'),
  positionY: document.querySelector('#positionY'),
  nodeWidthField: document.querySelector('#nodeWidthField'),
  nodeHeightField: document.querySelector('#nodeHeightField'),
  nodeWidth: document.querySelector('#nodeWidth'),
  nodeHeight: document.querySelector('#nodeHeight'),
  imageAspectToggle: document.querySelector('#imageAspectToggle'),
  imageAspectRatioLocked: document.querySelector('#imageAspectRatioLocked'),
  visibleConditionMode: document.querySelector('#visibleConditionMode'),
  openConditionEditor: document.querySelector('#openConditionEditor'),
  disabledConditionMode: document.querySelector('#disabledConditionMode'),
  openDisabledConditionEditor: document.querySelector('#openDisabledConditionEditor'),
  conditionEditorDialog: document.querySelector('#conditionEditorDialog'),
  conditionExpression: document.querySelector('#conditionExpression'),
  conditionExpressionStatus: document.querySelector('#conditionExpressionStatus'),
  conditionAutocomplete: document.querySelector('#conditionAutocomplete'),
  conditionOperatorList: document.querySelector('#conditionOperatorList'),
  conditionVariableList: document.querySelector('#conditionVariableList'),
  saveConditionEditor: document.querySelector('#saveConditionEditor'),
  actionValue: document.querySelector('#actionValue'),
  openButtonActionEditor: document.querySelector('#openButtonActionEditor'),
  buttonActionEditorDialog: document.querySelector('#buttonActionEditorDialog'),
  buttonActionEditorTitle: document.querySelector('#buttonActionEditorTitle'),
  buttonActionEditorDescription: document.querySelector('#buttonActionEditorDescription'),
  addButtonAction: document.querySelector('#addButtonAction'),
  buttonActionTypeMenu: document.querySelector('#buttonActionTypeMenu'),
  buttonActionInteractionShield: document.querySelector('#buttonActionInteractionShield'),
  buttonActionPreviewList: document.querySelector('#buttonActionPreviewList'),
  buttonActionPreviewEmpty: document.querySelector('#buttonActionPreviewEmpty'),
  buttonActionPagination: document.querySelector('#buttonActionPagination'),
  previousButtonActionPage: document.querySelector('#previousButtonActionPage'),
  nextButtonActionPage: document.querySelector('#nextButtonActionPage'),
  buttonActionPageStatus: document.querySelector('#buttonActionPageStatus'),
  buttonActionVariablePicker: document.querySelector('#buttonActionVariablePicker'),
  buttonActionVariableSearch: document.querySelector('#buttonActionVariableSearch'),
  buttonActionVariablePickerList: document.querySelector('#buttonActionVariablePickerList'),
  closeButtonActionVariablePicker: document.querySelector('#closeButtonActionVariablePicker'),
  buttonActionLevelPicker: document.querySelector('#buttonActionLevelPicker'),
  buttonActionLevelSearch: document.querySelector('#buttonActionLevelSearch'),
  buttonActionLevelPickerList: document.querySelector('#buttonActionLevelPickerList'),
  closeButtonActionLevelPicker: document.querySelector('#closeButtonActionLevelPicker'),
  // [DIY新增-弹窗动作选择器] 使用独立搜索框与列表，不复用关卡元素，避免切换选择器时残留旧筛选结果。
  buttonActionPopupPicker: document.querySelector('#buttonActionPopupPicker'),
  buttonActionPopupSearch: document.querySelector('#buttonActionPopupSearch'),
  buttonActionPopupPickerList: document.querySelector('#buttonActionPopupPickerList'),
  closeButtonActionPopupPicker: document.querySelector('#closeButtonActionPopupPicker'),
  buttonActionValidationMessage: document.querySelector('#buttonActionValidationMessage'),
  buttonActionIncompleteDialog: document.querySelector('#buttonActionIncompleteDialog'),
  buttonActionIncompleteMessage: document.querySelector('#buttonActionIncompleteMessage'),
  cancelButtonActionIncomplete: document.querySelector('#cancelButtonActionIncomplete'),
  confirmButtonActionIncomplete: document.querySelector('#confirmButtonActionIncomplete'),
  nodeRenderProperties: document.querySelector('#nodeRenderProperties'),
  nodeInteractionProperties: document.querySelector('#nodeInteractionProperties'),
  buttonComponentReferenceField: document.querySelector('#buttonComponentReferenceField'),
  buttonComponentReferenceLabel: document.querySelector('#buttonComponentReferenceLabel'),
  buttonComponentReference: document.querySelector('#buttonComponentReference'),
  disabledConditionField: document.querySelector('#disabledConditionField'),
  buttonLiveCanvas: document.querySelector('#buttonLiveCanvas'),
  buttonLiveControl: document.querySelector('#buttonLiveControl'),
  buttonLiveChildren: document.querySelector('#buttonLiveChildren'),
  buttonPreviewDisabled: document.querySelector('#buttonPreviewDisabled'),
  buttonDeleteDialog: document.querySelector('#buttonDeleteDialog'),
  buttonDeleteTitle: document.querySelector('#buttonDeleteTitle'),
  buttonDeleteMessage: document.querySelector('#buttonDeleteMessage'),
  dependencyDeleteDialog: document.querySelector('#dependencyDeleteDialog'),
  dependencyDeleteTitle: document.querySelector('#dependencyDeleteTitle'),
  dependencyDeleteMessage: document.querySelector('#dependencyDeleteMessage'),
  dependencyDeleteReferences: document.querySelector('#dependencyDeleteReferences'),
  cancelDependencyDelete: document.querySelector('#cancelDependencyDelete'),
  confirmDependencyDelete: document.querySelector('#confirmDependencyDelete'),
  dependencyCleanupDialog: document.querySelector('#dependencyCleanupDialog'),
  dependencyCleanupStatus: document.querySelector('#dependencyCleanupStatus'),
  dependencyCleanupProgress: document.querySelector('#dependencyCleanupProgress'),
  ddImageName: document.querySelector('#ddImageName'),
  ddImagePreview: document.querySelector('#ddImagePreview'),
  ddImageInfo: document.querySelector('#ddImageInfo'),
  resourceStatus: document.querySelector('#resourceStatus'),
  resourceStatusDot: document.querySelector('#resourceStatusDot'),
  projectDisplayName: document.querySelector('#projectDisplayName'),
  editProjectInfo: document.querySelector('#editProjectInfo'),
  projectHome: document.querySelector('#projectHome'),
  projectHomeThemeSwitch: document.querySelector('#projectHomeThemeSwitch'),
  projectHomeNew: document.querySelector('#projectHomeNew'),
  projectHomeOpen: document.querySelector('#projectHomeOpen'),
  projectHomeRecentList: document.querySelector('#projectHomeRecentList'),
  projectNameDialog: document.querySelector('#projectNameDialog'),
  projectNameInput: document.querySelector('#projectNameInput'),
  projectNameMessage: document.querySelector('#projectNameMessage'),
  closeProjectName: document.querySelector('#closeProjectName'),
  cancelProjectName: document.querySelector('#cancelProjectName'),
  saveProjectName: document.querySelector('#saveProjectName'),
  projectSettingsDialog: document.querySelector('#projectSettingsDialog'),
  projectSettingsTitle: document.querySelector('#projectSettingsTitle'),
  projectSettingsSubtitle: document.querySelector('#projectSettingsSubtitle'),
  projectSettingsName: document.querySelector('#projectSettingsName'),
  projectSettingsAuthor: document.querySelector('#projectSettingsAuthor'),
  projectSettingsPackageMiddle: document.querySelector('#projectSettingsPackageMiddle'),
  projectSettingsPackageSuffix: document.querySelector('#projectSettingsPackageSuffix'),
  projectSettingsPackageIdLock: document.querySelector('#projectSettingsPackageIdLock'),
  projectSettingsPackageIdWarning: document.querySelector('#projectSettingsPackageIdWarning'),
  projectSettingsVersion: document.querySelector('#projectSettingsVersion'),
  projectSettingsDescription: document.querySelector('#projectSettingsDescription'),
  projectSettingsIconCanvas: document.querySelector('#projectSettingsIconCanvas'),
  projectSettingsIconCrop: document.querySelector('#projectSettingsIconCrop'),
  projectSettingsIconZoom: document.querySelector('#projectSettingsIconZoom'),
  projectSettingsIconOffsetX: document.querySelector('#projectSettingsIconOffsetX'),
  projectSettingsIconOffsetY: document.querySelector('#projectSettingsIconOffsetY'),
  projectSettingsIconInput: document.querySelector('#projectSettingsIconInput'),
  chooseProjectSettingsIcon: document.querySelector('#chooseProjectSettingsIcon'),
  clearProjectSettingsIcon: document.querySelector('#clearProjectSettingsIcon'),
  projectSettingsMessage: document.querySelector('#projectSettingsMessage'),
  closeProjectSettings: document.querySelector('#closeProjectSettings'),
  cancelProjectSettings: document.querySelector('#cancelProjectSettings'),
  saveProjectSettings: document.querySelector('#saveProjectSettings'),
  projectSaveStatus: document.querySelector('#projectSaveStatus'),
  newProject: document.querySelector('#newProject'),
  saveProject: document.querySelector('#saveProject'),
  openProject: document.querySelector('#openProject'),
  exportRuntimePackage: document.querySelector('#exportRuntimePackage'),
  chooseDllExportTemplate: document.querySelector('#chooseDllExportTemplate'),
  dllExportTemplateInput: document.querySelector('#dllExportTemplateInput'),
  dllExportTemplateHint: document.querySelector('#dllExportTemplateHint'),
  dllExportDialog: document.querySelector('#dllExportDialog'),
  closeDllExport: document.querySelector('#closeDllExport'),
  cancelDllExport: document.querySelector('#cancelDllExport'),
  prepareDllExport: document.querySelector('#prepareDllExport'),
  dllExportPackageName: document.querySelector('#dllExportPackageName'),
  dllExportPackageNameHint: document.querySelector('#dllExportPackageNameHint'),
  dllExportAuthor: document.querySelector('#dllExportAuthor'),
  dllExportAuthorHint: document.querySelector('#dllExportAuthorHint'),
  dllExportPackageMiddle: document.querySelector('#dllExportPackageMiddle'),
  dllExportPackageSuffix: document.querySelector('#dllExportPackageSuffix'),
  dllExportPackageIdLock: document.querySelector('#dllExportPackageIdLock'),
  dllExportPackageIdWarning: document.querySelector('#dllExportPackageIdWarning'),
  dllExportVersion: document.querySelector('#dllExportVersion'),
  dllExportDescription: document.querySelector('#dllExportDescription'),
  dllExportForceBakeNativeImages: document.querySelector('#dllExportForceBakeNativeImages'),
  chooseDllExportIcon: document.querySelector('#chooseDllExportIcon'),
  dllExportIconInput: document.querySelector('#dllExportIconInput'),
  dllExportRemoveIcon: document.querySelector('#dllExportRemoveIcon'),
  dllExportIconCanvas: document.querySelector('#dllExportIconCanvas'),
  dllExportIconCrop: document.querySelector('#dllExportIconCrop'),
  dllExportIconZoom: document.querySelector('#dllExportIconZoom'),
  dllExportIconOffsetX: document.querySelector('#dllExportIconOffsetX'),
  dllExportIconOffsetY: document.querySelector('#dllExportIconOffsetY'),
  dllExportError: document.querySelector('#dllExportError'),
  projectFileInput: document.querySelector('#projectFileInput'),
  projectLoadConfirmDialog: document.querySelector('#projectLoadConfirmDialog'),
  projectLoadProgressDialog: document.querySelector('#projectLoadProgressDialog'),
  projectLoadProgressBar: document.querySelector('#projectLoadProgressBar'),
  projectLoadProgressStage: document.querySelector('#projectLoadProgressStage'),
  projectLoadProgressDetail: document.querySelector('#projectLoadProgressDetail'),
  cancelProjectLoad: document.querySelector('#cancelProjectLoad'),
  confirmProjectLoad: document.querySelector('#confirmProjectLoad'),
  projectNewConfirmDialog: document.querySelector('#projectNewConfirmDialog'),
  cancelProjectNew: document.querySelector('#cancelProjectNew'),
  discardProjectNew: document.querySelector('#discardProjectNew'),
  saveProjectNew: document.querySelector('#saveProjectNew'),
  projectFileMessageDialog: document.querySelector('#projectFileMessageDialog'),
  projectFileMessageText: document.querySelector('#projectFileMessageText'),
  closeProjectFileMessage: document.querySelector('#closeProjectFileMessage'),
  confirmProjectFileMessage: document.querySelector('#confirmProjectFileMessage'),
  projectFontMissingDialog: document.querySelector('#projectFontMissingDialog'),
  projectFontMissingList: document.querySelector('#projectFontMissingList'),
  projectFontMissingHint: document.querySelector('#projectFontMissingHint'),
  closeProjectFontMissing: document.querySelector('#closeProjectFontMissing'),
  cancelProjectFontMissing: document.querySelector('#cancelProjectFontMissing'),
  chooseProjectFontDirectory: document.querySelector('#chooseProjectFontDirectory'),
  chooseProjectFontFile: document.querySelector('#chooseProjectFontFile'),
  replaceProjectFonts: document.querySelector('#replaceProjectFonts'),
  resourceBinding: document.querySelector('#resourceBinding'),
  resourceBindingDetail: document.querySelector('#resourceBindingDetail'),
  recheckResources: document.querySelector('#recheckResources'),
  statusCoordinate: document.querySelector('#statusCoordinate'),
  themeSwitch: document.querySelector('#themeSwitch'),
  resourceDialog: document.querySelector('#resourceDialog'),
  resourceDialogMessage: document.querySelector('#resourceDialogMessage'),
  selectedXmlFile: document.querySelector('#selectedXmlFile'),
  selectedImagesDirectory: document.querySelector('#selectedImagesDirectory'),
  chooseXml: document.querySelector('#chooseXml'),
  chooseImagesDirectory: document.querySelector('#chooseImagesDirectory'),
  reloadBoundResources: document.querySelector('#reloadBoundResources'),
  muteResourceWarning: document.querySelector('#muteResourceWarning'),
  xmlFileInput: document.querySelector('#xmlFileInput'),
  imagesDirectoryInput: document.querySelector('#imagesDirectoryInput'),
  customImageInput: document.querySelector('#customImageInput'),
  shapeEditorDialog: document.querySelector('#shapeEditorDialog'),
  shapeAssetName: document.querySelector('#shapeAssetName'),
  shapeAssetKind: document.querySelector('#shapeAssetKind'),
  shapeAssetWidth: document.querySelector('#shapeAssetWidth'),
  shapeAssetHeight: document.querySelector('#shapeAssetHeight'),
  shapeAssetFill: document.querySelector('#shapeAssetFill'),
  shapeAssetOpacity: document.querySelector('#shapeAssetOpacity'),
  shapeAssetOpacityValue: document.querySelector('#shapeAssetOpacityValue'),
  shapeAssetStrokeEnabled: document.querySelector('#shapeAssetStrokeEnabled'),
  shapeAssetStrokeFields: document.querySelector('#shapeAssetStrokeFields'),
  shapeAssetStroke: document.querySelector('#shapeAssetStroke'),
  shapeAssetStrokeWidth: document.querySelector('#shapeAssetStrokeWidth'),
  shapeAssetRadiusField: document.querySelector('#shapeAssetRadiusField'),
  shapeAssetRadius: document.querySelector('#shapeAssetRadius'),
  shapeEditorPreview: document.querySelector('#shapeEditorPreview'),
  createShapeAsset: document.querySelector('#createShapeAsset'),
  shapeEditorTitle: document.querySelector('#shapeEditorTitle'),
  shapeDeleteDialog: document.querySelector('#shapeDeleteDialog'),
  shapeDeleteTitle: document.querySelector('#shapeDeleteTitle'),
  shapeDeleteMessage: document.querySelector('#shapeDeleteMessage'),
};

let sceneState = createSceneState(testDllScene);
// [DIY新增-图层树状态初始化] 旧场景没有 folder 字段时由模块自动将全部节点放在根图层。
let layerTreeState = createLayerTreeState({ nodes: sceneState.nodes, rootName: 'Page01' });
// [DIY新增-Scenes 状态初始化] 每个场景分别持有 Scene state、图层树和选中节点 ID。
const sceneManager = createSceneManagerState({
  initialScene: {
    id: 'scene_1',
    name: 'Page01',
    sceneState,
    layerTreeState,
    activeNodeId: sceneState.nodes[0]?.id ?? null,
  },
  createSceneState,
  createLayerTreeState,
});
// [DIY新增-场景重命名会话] 只暂存当前弹窗正在编辑的场景 ID，不改变活动场景。
let renamingSceneId = null;
// [DIY新增-场景分页 UI 状态] 页号只用于当前下拉面板，页内场景数据仍由 sceneManager 提供。
let scenePageIndex = 0;
// [DIY新增-Scenes 菜单控制器句柄] 供网格/吸附互斥和 Escape 关闭操作复用。
let sceneMenuController = null;
const canvasPreferences = createCanvasPreferences();
const controlAlignmentSnapper = createControlAlignmentSnapper();
const customAssetLibrary = createCustomAssetLibrary();
// 形状贴图仅为制作器编辑资源，不绑定或改写现有场景 JSON。
const shapeAssetLibrary = createShapeAssetLibrary();
// [DIY新增-按钮控件制作器] 按钮控件暂存在独立资源库中；后续接入拖拽画布时再扩展，不混入 Scene 节点。
const buttonComponentLibrary = createButtonComponentLibrary();
// 子控件图层仅在按钮控件编辑会话内管理，保存到按钮资源草稿而不触碰 Scenes JSON。
const buttonChildLayerManager = createButtonChildLayerManager();
// 变量只归属现有 Save / Data / Config 顶层分区；暂不写入或扩展 JSON 导出。
const variableLibrary = createVariableLibrary();
const fontComponentLibrary = createFontComponentLibrary();
const customFontLibrary = createCustomFontLibrary();
// 工程读取只使用页面启动时已读取的系统字体目录；缺失字体未确认前绝不替换当前工程。
const projectFontResolver = createProjectFontResolver({ readSystemFontFamilies, customFontLibrary });
// [DIY新增-页面启动系统字体读取控制器] 工程读取不再请求系统字体；页面启动门禁完成后统一刷新字体目录并恢复本地资源。
const systemFontStartupController = createSystemFontStartupController({
  dialog: elements.systemFontStartupDialog,
  trigger: elements.readSystemFontsOnStartup,
  status: elements.systemFontStartupStatus,
  readSystemFontFamilies,
  applyCatalog: applySystemFontCatalog,
  fallbackCatalog: { source: 'fallback', families: FALLBACK_FONTS.map((family) => ({ family, label: family })) },
  // [DIY修复-启动弹窗顺序] 工程主页在启动即展示；只有字体读取完成后才允许检查
  // 原生资源，避免本地资源选择窗口抢在字体授权窗口前出现。
  onContinue: () => { void restoreSavedResourceBinding(); },
});
const textComponentPreview = createTextComponentPreview({
  canvas: document.querySelector('.text-preview-canvas'),
  preview: elements.textPreviewValue,
  content: elements.textComponentContent,
  fontFamily: elements.textFontFamily,
  fontSize: elements.textFontSize,
  fontWeight: elements.textFontWeight,
  italic: elements.textFontItalic,
  textAlign: elements.textAlign,
  verticalAlign: elements.textVerticalAlign,
  textColor: elements.textColor,
  strokeEnabled: elements.textStrokeEnabled,
  strokeColor: elements.textStrokeColor,
  strokeWidth: elements.textStrokeWidth,
  strokeFields: elements.textStrokeFields,
  shadowEnabled: elements.textShadowEnabled,
  shadowColor: elements.textShadowColor,
  shadowX: elements.textShadowX,
  shadowY: elements.textShadowY,
  shadowBlur: elements.textShadowBlur,
  shadowFields: elements.textShadowFields,
});
let activeButtonDraft = null;
let activeButtonPickerState = null;
// 按钮状态文字是按钮内部定义，不复用左侧“控件 / 文字”资源。
let activeButtonTextState = null;
let activeButtonChildImageId = null;
let activeButtonChildTextId = null;
let pendingCustomFontTarget = 'text';
let pendingProjectFontLoad = null;
let pendingProjectFontRequirement = null;
let activeButtonPickerTab = 'native';
// 仅用于按钮控件制作器预览的两种拖动会话，不会影响场景画布的拖动逻辑。
let buttonChildLayerDragId = null;
let buttonChildCanvasDrag = null;
// 子控件管理时默认关闭按钮状态交互；只有列表中选中主节点才允许预览按钮响应鼠标。
let buttonPreviewMainNodeInteractive = false;
let buttonPickerRenderVersion = 0;
const buttonPickerObjectUrls = new Set();
let buttonPreviewInteraction = 'default';
// [DIY新增-按钮混合动作会话] 动作草稿仅在弹窗内变更；关闭弹窗时才一次性写回节点并提交外部工程历史。
let buttonActionSession = null;
// [DIY新增-动作草稿共享模块] 不把弹窗回调复制成第二套按钮动作逻辑；具体宿主的保存时机仍由各自会话决定。
const actionDraftUtils = window.PvzBetaDIYMaker.actionDraftUtils;
let buttonActionPreviewPage = 1;
// [DIY按钮动作-连续列表] 动作不分页；列表最多露出五条，其余通过自身滚动条继续编辑。
const buttonActionPreviewPageSize = 5;
let activeButtonActionVariableId = null;
let activeButtonActionLevelId = null;
// [DIY新增-弹窗动作选择] 单独保存当前正选择弹窗的动作 ID，不能与变量/关卡选择状态共用。
let activeButtonActionPopupId = null;
// [DIY动作未完成确认] 只临时保存等待确认丢弃的动作 ID；确认前不得修改会话草稿。
let pendingIncompleteButtonActionIds = null;
let editingButtonComponentId = null;
// 画布按钮与左侧模板分开编辑：这里记录的节点只会写回自身的控件快照。
let editingButtonNodeId = null;
let pendingButtonDeleteId = null;
let pendingDependencyDeletion = null;
let approvedDependencyDeletion = null;
let editingFontComponentId = null;
let pendingFontDeleteId = null;
// 形状编辑会话只保存资源 ID；确认保存时才替换 SVG URL 并刷新所有引用位置。
let editingShapeAssetId = null;
let pendingShapeDeleteId = null;
let pendingCustomAssetDeleteId = null;
const buttonImageStates = Object.freeze(['default', 'hover', 'pressed', 'disabled']);
let boundResources = null;
// [DIY修复-资源扫描超时] 本地目录句柄失效或浏览器枚举卡住时，不能让界面永久显示“检查中”。
let resourceCheckSequence = 0;
const resourceCheckTimeoutMs = 20000;
let activeNodeId = sceneManager.getActiveScene()?.activeNodeId ?? null;
// [DIY新增-图层拖放会话] HTML Drag & Drop 状态仅用于图层面板排序与文件夹归类。
let layerDragState = null;
let editingLayerFolderId = null;
let previewObjectUrl = null;
const sceneImageUrls = new Set();
let pendingBinding = { resourcesXmlHandle: null, imagesDirectoryHandle: null, resourcesXmlFile: null, imagesFiles: null, imagesDirectoryName: null };
let resourceViewMode = 'list';
let resourceDrag = null;
let canvasMove = null;
// 字体与形状贴图共用矩形缩放会话；普通图片仍保持原始尺寸拖拽逻辑。
let fontResize = null;
// 仅在当前编辑会话中记录用户手动压缩过的文字矩形，避免自动扩展覆盖用户指定的显示范围。
const manuallyResizedFontNodes = new WeakSet();
let activeResourceFolder = 'root';
let canvasClipboard = null;
let assetSearchQuery = '';
// 从画布节点跳转来源控件时使用精确 ID 过滤，不受同名控件或其他资源干扰。
let pinnedButtonComponentId = null;

function getNode(nodeId) {
  return sceneState.getNode(nodeId);
}

function hasReservedSearchCharacter(name) {
  return /"/.test(String(name ?? ''));
}

const reservedSearchCharacterMessage = '名称不能包含双引号；双引号保留给精确搜索。';

function getImageNodeScale(node, axis) {
  const value = Number(node?.[axis === 'x' ? 'scaleX' : 'scaleY']);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

// [DIY修复-形状实例快照] 已放置的形状不能依赖资源卡的 Object URL；工程读取或资源模板改名后，
// 节点仍应保持创建当时的形状、尺寸与八方向编辑能力。
function createShapeNodePreviewSource(definition) {
  const normalized = shapeAssetLibrary.normalizeDefinition(definition);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(shapeAssetLibrary.createSvg(normalized))}`;
}

function ensureNodeShapeSnapshot(node) {
  if (!node || node.type !== '图片') return null;
  if (node.shapeDefinition) return node.shapeDefinition;
  const asset = shapeAssetLibrary.get(String(node.ddImage ?? ''));
  if (!asset) return null;
  node.shapeDefinition = structuredClone(asset.definition);
  node.shapePreviewUrl = createShapeNodePreviewSource(node.shapeDefinition);
  node.aspectRatioLocked = false;
  return node.shapeDefinition;
}

function isShapeNode(node) {
  return Boolean(node?.type === '图片' && (node.shapeDefinition || shapeAssetLibrary.get(String(node.ddImage ?? ''))));
}

function getNodeDisplaySize(node) {
  if (!node) return { width: 0, height: 0 };
  if (node.type !== '图片') return { width: node.width, height: node.height };
  // 形状使用节点自身的逻辑尺寸，不再被旧工程遗留的 scaleX/scaleY 二次缩放。
  if (isShapeNode(node)) return { width: Math.max(1, Number(node.width) || 1), height: Math.max(1, Number(node.height) || 1) };
  return {
    width: Math.max(1, Number(node.width) * getImageNodeScale(node, 'x')),
    height: Math.max(1, Number(node.height) * getImageNodeScale(node, 'y')),
  };
}

const resourceFolderPaths = Object.freeze({
  root: Object.freeze([{ id: 'root', label: '控件' }]),
  images: Object.freeze([{ id: 'root', label: '控件' }, { id: 'images', label: '贴图' }]),
  native: Object.freeze([{ id: 'root', label: '控件' }, { id: 'images', label: '贴图' }, { id: 'native', label: '原生贴图' }]),
  custom: Object.freeze([{ id: 'root', label: '控件' }, { id: 'images', label: '贴图' }, { id: 'custom', label: '自定义贴图' }]),
  shapes: Object.freeze([{ id: 'root', label: '控件' }, { id: 'images', label: '贴图' }, { id: 'shapes', label: '形状贴图' }]),
  button: Object.freeze([{ id: 'root', label: '控件' }, { id: 'button', label: '按钮' }]),
  text: Object.freeze([{ id: 'root', label: '控件' }, { id: 'text', label: '文字' }]),
});

function renderAssetTitle(folder) {
  const path = resourceFolderPaths[folder] ?? resourceFolderPaths.root;
  const crumbs = path.map((part, index) => {
    const isCurrent = index === path.length - 1;
    const label = isCurrent
      ? `<strong>${part.label}</strong>`
      : `<button type="button" data-resource-folder="${part.id}">${part.label}</button>`;
    return `${index === 0 ? '' : '<span aria-hidden="true">/</span>'}${label}`;
  }).join('');
  const showViewActions = folder === 'native' || folder === 'custom' || folder === 'shapes';
  const actions = showViewActions
    ? '<span class="asset-view-actions"><button type="button" data-resource-view="list" aria-label="列表查看">☷</button><button type="button" data-resource-view="icons" aria-label="图标查看">▦</button></span>'
    : '';
  elements.assetSectionTitle.innerHTML = `<span class="resource-path">${crumbs}</span>${actions}`;
  elements.assetSectionTitle.querySelector(`[data-resource-view="${resourceViewMode}"]`)?.classList.add('active');
}

function setResourceBindingVisibility(visible) {
  elements.resourceBinding.hidden = !visible;
}

function matchesAssetSearch(...values) {
  const exactMatch = String(assetSearchQuery ?? '').trim().match(/^"([^"]*)"$/);
  if (exactMatch) {
    const expected = String(exactMatch[1] ?? '').trim();
    return values.some((value) => String(value ?? '').trim() === expected);
  }
  return matchesPinyinResourceSearch(assetSearchQuery, ...values);
}

function clearAssetSearch() {
  assetSearchQuery = '';
  pinnedButtonComponentId = null;
  elements.assetSearch.value = '';
}

// [DIY工程文件-会话元数据初始化] 控制器装配期间可能采集历史快照，工程名必须先完成初始化，
// 不能等到历史状态实例之后再声明，否则首次渲染会触发 TDZ 错误。
let currentProjectName = '未命名 DIY 包';
let currentProjectCreatedAt = new Date().toISOString();
// [DIY工程信息] 名称、作者、包标识符、版本、简介与裁剪后的图标随工程文件保存；浏览器文件句柄仅用于最近工程。
let currentProjectInfo = normalizeProjectInfo();
let currentProjectFileHandle = null;
let pendingProjectFileHandle = null;
let projectDirty = false;
let pendingProjectFile = null;
let pendingProjectNameHistoryBefore = null;

// [DIY新增-DLL 导出配置] 此阶段仅打开配置窗口；旧的 JSON/资源 ZIP 导出函数保留，
// 之后由正式 DLL 构建步骤复用，不可因 UI 接入而删除。
const dllExportMenuController = createDllExportMenuController({
  elements,
  getDefaultPackageName: () => currentProjectName,
  getDefaultProjectInfo: () => currentProjectInfo,
  // [DIY导出-原生缩放防偏移] 检测到任意缩放的原生 DDImage（含按钮子贴图）时，
  // DLL 导出窗口必须强制启用烘焙，避免用户遗漏后得到偏移的运行时画面。
  shouldForceBakeNativeImages: () => shouldForceBakeNativeImages(captureProjectHistorySnapshot(), {
    resolveNativeAddress: (resourceId) => findDDImage(resourceId)?.address ?? null,
  }),
  // [DIY打包-DLL 场景资源] JSON 与 Image(ID) 的透明 PNG 必须同步生成并一起写入 DLL。
  // 原生 DDImage 仍只写稳定地址，绝不重复烘焙游戏已有贴图。
  getRuntimeExportPlan: async ({ forceBakeNativeImages = false } = {}) => {
    const snapshot = captureProjectHistorySnapshot();
    const legacyLevels = (snapshot.levels?.levels ?? []).filter((level) => !Array.isArray(level.diyPatches));
    const levelDiyBytesById = new Map(await Promise.all(legacyLevels.map(async (level) => {
      const sourceFile = levelPanelController.getLevelSourceFile(level.id);
      if (!sourceFile) throw new Error(`关卡“${level.name}”未保留 βdiy 文件，请在关卡编辑中重新选择一次文件后再导出`);
      return [String(level.id), new Uint8Array(await sourceFile.arrayBuffer())];
    })));
    const plan = createRuntimeJsonExportPlan(snapshot, {
      levelDiyBytesById,
      resolveNativeAddress: (resourceId) => findDDImage(resourceId)?.address ?? null,
      // [DIY导出-原生资源组] 地址只能定位 DDImage；资源组决定游戏何时真正加载对应 PNG。
      resolveNativeResourceGroup: (resourceId) => {
        const entry = findDDImage(resourceId);
        return entry ? boundResources?.manifest?.get(entry.name)?.resourceGroup ?? null : null;
      },
      forceBakeNativeImages,
    });
    const rasterizer = createRuntimeTransparentRasterizer({
      resolveImage: async (image) => {
        if (typeof image === 'string') {
          const nativeEntry = findDDImage(image);
          if (nativeEntry && boundResources) return (await loadPreviewForDDImage(nativeEntry, boundResources))?.objectUrl ?? null;
          return customAssetLibrary.get(image)?.objectUrl ?? null;
        }
        if (!image) return null;
        if (image.objectUrl) return image.objectUrl;
        if (image.source === 'custom') return customAssetLibrary.get(image.resourceId)?.objectUrl ?? null;
        if (image.source === 'shapes') return shapeAssetLibrary.get(image.resourceId)?.objectUrl ?? null;
        // 强制烘焙原生 DDImage 时，通过当前已绑定的本地资源读取预览地址；
        // 不能把 0x 地址交给浏览器 Canvas，否则会生成空白 PNG。
        const nativeId = image.source === 'native' ? (image.resourceId ?? image.name) : (image.resourceId ?? image.address);
        const nativeEntry = nativeId ? findDDImage(nativeId) : null;
        if (nativeEntry && boundResources) return (await loadPreviewForDDImage(nativeEntry, boundResources))?.objectUrl ?? null;
        return null;
      },
    });
    const entries = await Promise.all(plan.resources.map((task) => rasterizer.rasterize(task)));
    return {
      runtimeJson: plan.runtimeJson,
      images: await Promise.all(entries.map(async (entry) => ({
        id: entry.id,
        data: new Uint8Array(await entry.blob.arrayBuffer()),
      }))),
    };
  },
});

// [DIY工程主页] 优先复用用户此前授权的文件句柄；file:// 页面没有句柄时改读本机缓存的 JSON 快照。
const projectHomeController = createProjectHomeController({
  elements,
  listRecentProjects,
  removeRecentProject,
  onNew: () => openProjectSettings('new'),
  onOpen: () => { void openProjectPicker(); },
  onOpenRecent: async (entry) => {
    const { file, handle } = await resolveRecentProject(entry);
    pendingProjectFileHandle = handle;
    void requestProjectLoad(file);
    return true;
  },
});

// [DIY预留-关卡本地会话] 关卡尚未拥有 JSON/导出格式；目录读取结果仅保留在当前页面会话。
// 新增/删除仍须进入工程历史，撤回重做只恢复会话中的名称与来源信息。
const levelPanelController = createLevelPanelController({
  elements,
  variableLibrary,
  captureHistory: captureProjectHistorySnapshot,
  onMutation: (before, event) => recordProjectHistoryFromSnapshot(before, event),
  beforeDeleteLevel: (level) => prepareLevelDependencyDeletion(level),
  // [DIY修复-关卡胜利变量新建] 延迟引用变量面板，确保真实保存变量后先写独立历史，再回填关卡草稿。
  openVariableEditor: (...args) => variablePanelController.openEditor(...args),
  // [DIY预留-关卡浏览器校验接入] 仅在浏览器导入关卡文件时调用；不触碰 DIY 读取器工程或导出格式。
  validateBetaDiyFile: window.PvzBetaDIYMaker.validateBetaDiyFile,
  // [DIY导出-关卡差异持久化] 文件选择后立即转为 NormalDIY 差异，保存工程时只写这些小段。
  createDiyDifferencePatches: window.PvzBetaDIYMaker.createNormalDiyDifferencePatches,
});

// [DIY新增-弹窗会话控制器] 弹窗本体只在其编辑器完整保存时写入内存；动作草稿通过下方共用动作窗口编辑。
const popupPanelController = createPopupPanelController({
  elements,
  captureHistory: captureProjectHistorySnapshot,
  // 弹窗只能由左侧页签完整保存；动作编辑器仅选择现有弹窗，不得越过动作草稿直接改动弹窗库。
  onMutation: (before, event) => recordProjectHistoryFromSnapshot(before, event),
  openActionEditor: openPopupCallbackActionEditor,
  beforeDeletePopup: (popup) => preparePopupDependencyDeletion(popup),
});

const variablePanelController = createVariablePanelController({
  elements,
  variableLibrary,
  matchesSearch: matchesAssetSearch,
  clearSearch: clearAssetSearch,
  showControls: renderResourceRoot,
  setResourceBindingVisibility,
  // [DIY修复-变量历史显式事务] 变量保存与删除不能只依赖 DOM 全局监听器，成功写入后由面板明确提交历史。
  captureHistory: captureProjectHistorySnapshot,
  onMutation: (before, event) => recordProjectHistoryFromSnapshot(before, event),
  beforeDeleteVariable: (scope, entry) => prepareVariableDependencyDeletion(scope, entry),
  popupPanelController,
});

const conditionEditorController = createConditionEditorController({
  elements,
  getVariableGroups: () => variableLibrary.scopes.map((scope) => ({
    scope,
    entries: variableLibrary.list(scope),
  })),
  onCreateVariable: (scope) => {
    variablePanelController.openEditor(scope, null, {
      onSaved: () => {
        conditionEditorController.renderVariableReferences();
        conditionEditorController.renderAutocomplete();
      },
    });
  },
});

// [DIY新增-工程历史快照采集] 收集所有场景、节点、图层文件夹、变量、控件模板及默认/当前编辑状态。
function captureProjectHistorySnapshot() {
  return {
    // [DIY新增-工程名称历史] 名称只用于浏览器会话内的撤回/重做；写入 JSON 时由文件控制器剔除。
    projectMeta: { name: currentProjectName, info: currentProjectInfo },
    scenes: sceneManager.getSnapshot(),
    variables: variableLibrary.getSnapshot(),
    buttonComponents: buttonComponentLibrary.getSnapshot(),
    fontComponents: fontComponentLibrary.getSnapshot(),
    shapeAssets: shapeAssetLibrary.getSnapshot(),
    // 自定义贴图的字节不重复塞进每条 Ctrl+Z 快照；只记录可见资源 ID，文件与 URL
    // 由 customAssetLibrary 的会话缓存托管，直到对应历史分支明确被覆盖才回收。
    customAssets: customAssetLibrary.getHistorySnapshot(),
    levels: levelPanelController.getSnapshot(),
    // 弹窗不进入工程文件；但完整保存后的会话数据必须能随 Ctrl+Z / Ctrl+Shift+Z 恢复。
    popups: popupPanelController.getSnapshot(),
  };
}

// [DIY新增-工程历史比较归一化] 当前场景/节点选择和文件夹展开属于纯 UI 导航，不单独生成历史记录。
function normalizeProjectHistoryComparison(snapshot) {
  const normalized = structuredClone(snapshot);
  delete normalized.scenes.activeSceneId;
  normalized.scenes.scenes.forEach((scene) => {
    scene.activeNodeId = null;
    const stripExpanded = (entries) => (entries || []).forEach((entry) => {
      if (entry.kind === 'folder') {
        delete entry.expanded;
        stripExpanded(entry.children);
      }
    });
    if (scene.layerTree) {
      delete scene.layerTree.expanded;
      stripExpanded(scene.layerTree.children);
    }
  });
  // 这两个值只用于下一次分配稳定 ID，不是用户可见的工程内容。尤其是在“关卡胜利后
  // 设置变量”的草稿里新增又撤销一行时，nextVictoryActionId 仍会递增；不能因此生成一条
  // 笼统的“修改工程”历史。
  if (normalized.levels) {
    delete normalized.levels.nextId;
    delete normalized.levels.nextVictoryActionId;
  }
  // 自定义贴图已由 assetIds 表示可见集合；序号推进本身同样不应成为历史操作。
  if (normalized.customAssets) delete normalized.customAssets.nextId;
  return normalized;
}

// [DIY新增-历史恢复资源面板 UI 状态] 记录并恢复当前目录、精确搜索、视图、定位与滚动状态。
function captureProjectHistoryResourceUiState() {
  return {
    activeResourceFolder,
    assetSearchQuery,
    searchInputValue: elements.assetSearch.value,
    pinnedButtonComponentId,
    resourceViewMode,
    iconView: elements.assetList.classList.contains('icon-view'),
    scrollTop: elements.assetList.scrollTop,
  };
}

// [DIY新增-历史恢复资源面板 UI 状态] 资源局部刷新后恢复导航与滚动，不覆盖用户当前搜索和视图设置。
function restoreProjectHistoryResourceUiState(state) {
  activeResourceFolder = state.activeResourceFolder;
  assetSearchQuery = state.assetSearchQuery;
  elements.assetSearch.value = state.searchInputValue;
  pinnedButtonComponentId = state.pinnedButtonComponentId;
  resourceViewMode = state.resourceViewMode;
  elements.assetList.classList.toggle('icon-view', state.iconView);
  elements.assetList.scrollTop = state.scrollTop;
}

// [DIY新增-历史恢复根目录计数刷新] 根目录只更新摘要文字，不替换资源卡片或触碰原生贴图缩略图。
function updateProjectHistoryResourceRootSummary(folder) {
  if (folder === 'root') {
    const imageSummary = elements.assetList.querySelector('[data-open-image-folder] small');
    if (imageSummary) {
      imageSummary.textContent = `${boundResources ? '原生贴图已加载' : '原生贴图未绑定'} · ${customAssetLibrary.assets.length} 个自定义贴图 · ${shapeAssetLibrary.list().length} 个形状`;
    }
    const buttonSummary = elements.assetList.querySelector('[data-open-button-folder] small');
    if (buttonSummary) buttonSummary.textContent = `${buttonComponentLibrary.list().length} 个控件`;
    const textSummary = elements.assetList.querySelector('[data-open-text-folder] small');
    if (textSummary) textSummary.textContent = `${fontComponentLibrary.list().length} 个控件`;
    return;
  }

  if (folder === 'images') {
    const customSummary = elements.assetList.querySelector('[data-open-custom-folder] small');
    if (customSummary) customSummary.textContent = `${customAssetLibrary.assets.length} 个贴图`;
    const shapeSummary = elements.assetList.querySelector('[data-open-shape-folder] small');
    if (shapeSummary) shapeSummary.textContent = `${shapeAssetLibrary.list().length} 个形状`;
  }
}

// [DIY新增-历史恢复搜索结果局部渲染] 原生贴图不属于历史；自定义、形状与按钮按快照局部更新。
function renderProjectHistoryAssetSearchResults() {
  let count = 0;

  // 原生贴图始终保留既有 DOM；自定义贴图则随着可撤回快照按 ID 增删。
  elements.assetList.querySelectorAll('[data-resource-id]').forEach((item) => {
    const id = item.dataset.resourceId;
    const nativeResource = boundResources?.manifest.get(id);
    const customAsset = customAssetLibrary.get(id);
    if (nativeResource) {
      const catalogEntry = ddImageCatalog.find((entry) => entry.name === id);
      if (matchesAssetSearch(id, catalogEntry?.address, catalogEntry?.name)) count += 1;
      return;
    }
    if (customAsset) {
      if (matchesAssetSearch(customAsset.name, customAsset.id, '自定义贴图')) count += 1;
      else item.remove();
      return;
    }
    // [DIY新增-旧形状搜索项清理] 形状资源由工程历史管理，只移除旧形状项并按恢复后的定义重新生成。
    item.remove();
  });

  // 按钮/形状属于工程快照；自定义贴图单独按稳定 ID 维护。
  elements.assetList.querySelectorAll('.button-resource-item, .button-resource-empty').forEach((item) => {
    if (item.classList?.contains('custom-resource-item')) return;
    item.remove();
  });

  (customAssetLibrary.assets ?? [])
    .filter((asset) => matchesAssetSearch(asset.name, asset.id, '自定义贴图'))
    .forEach((asset) => {
      if (elements.assetList.querySelector(`[data-resource-id="${CSS.escape(asset.id)}"]`)) return;
      appendCustomResourceItem(elements.assetList, asset);
      count += 1;
    });

  shapeAssetLibrary.list()
    .filter((asset) => matchesAssetSearch(asset.name, asset.id, '形状贴图', shapeKindLabel(asset.kind)))
    .forEach((asset) => {
      appendShapeResourceItem(elements.assetList, asset);
      count += 1;
    });

  buttonComponentLibrary.list()
    .filter((component) => matchesAssetSearch(component.name, '按钮控件'))
    .forEach((component) => {
      elements.assetList.append(createButtonResourceItem(component));
      count += 1;
    });

  if (!count) {
    const empty = document.createElement('div');
    empty.className = 'button-resource-empty';
    empty.textContent = '没有匹配的控件';
    elements.assetList.append(empty);
  }
}

// [DIY新增-历史恢复资源刷新路由] 资源刷新判断独立于恢复协调函数；不把资源面板重绘塞入快照恢复流程。
const projectHistoryResourceRefresh = createProjectHistoryResourceRefresh({
  getUiState: captureProjectHistoryResourceUiState,
  restoreUiState: restoreProjectHistoryResourceUiState,
  refreshVariablePanel: () => variablePanelController.refresh(),
  renderers: {
    shapes: renderShapeImageFolder,
    custom: renderCustomImageFolder,
    buttons: renderButtonFolder,
    fonts: renderTextFolder,
    'images-summary': () => updateProjectHistoryResourceRootSummary('images'),
    'root-summary': () => updateProjectHistoryResourceRootSummary('root'),
    'search-results': renderProjectHistoryAssetSearchResults,
  },
});

// [DIY工程读取-可恢复贴图地址] 工程文件不能保存 blob URL。恢复快照后，形状与自定义贴图
// 必须重新指向各自资源库当前生成的 URL；不要把它们误当作原生 DDImage 去异步重读。
function rehydrateSceneLocalAssetPreviews() {
  // getScenes() 只提供场景菜单的轻量元数据，不能从那里取得 nodes。工程读取后的
  // 形状 SVG 会重新生成 URL，必须通过 Scene 管理器访问内部场景节点，逐项补回预览。
  // 否则 JSON 正确恢复了形状定义，但画布仍使用保存前已失效的 blob URL，只显示占位框。
  customAssetLibrary.assets.forEach((asset) => {
    if (asset?.objectUrl) sceneManager.refreshImageResourcePreview(asset.id, asset.objectUrl);
    if (!asset?.objectUrl) return;
    sceneManager.refreshButtonImageResourceReference(asset.id, asset);
    buttonComponentLibrary.refreshResourceReference(asset.id, asset);
  });
  shapeAssetLibrary.list().forEach((asset) => {
    if (!asset?.objectUrl) return;
    sceneManager.refreshImageResourcePreview(asset.id, asset.objectUrl);
    // 形状也可能被按钮状态贴图或按钮子贴图引用；读取工程后同样要从稳定 ID 补回 URL。
    sceneManager.refreshButtonImageResourceReference(asset.id, asset);
    buttonComponentLibrary.refreshResourceReference(asset.id, asset);
  });
}

// [DIY修复-工程历史恢复协调] 通过独立状态恢复模块重建 Scene 引用，并仅刷新快照实际影响的资源目录。
function restoreProjectHistorySnapshot(snapshot) {
  historyRestoreInProgress = true;
  const previousCustomAssets = customAssetLibrary.getHistorySnapshot();
  // [DIY修复-历史恢复左栏状态] 撤回/重做只能恢复工程内容；用户当前停留的控件、变量、关卡或弹窗页签不是工程历史。
  const leftPanelViewState = variablePanelController.getViewState?.();
  let customAssetsRestored = false;
  try {
    const previousSnapshot = captureProjectHistorySnapshot();
    // 旧会话快照可能尚未带 customAssets；只对新快照恢复可见资源集合。
    if (snapshot.customAssets) {
      if (customAssetLibrary.restoreHistorySnapshot(snapshot.customAssets) === false) return false;
      customAssetsRestored = true;
    }
    const restored = restoreProjectHistoryState(snapshot, previousSnapshot, {
      sceneManager,
      variableLibrary,
      buttonComponentLibrary,
      fontComponentLibrary,
      shapeAssetLibrary,
    });
    if (!restored?.ok) {
      if (customAssetsRestored) customAssetLibrary.restoreHistorySnapshot(previousCustomAssets);
      return false;
    }
    // [DIY预留-关卡历史恢复] 关卡不是导出数据；仅还原本次打开页面内的关卡卡片和递增编号。
    if (levelPanelController.restoreSnapshot(snapshot.levels) === false) {
      if (customAssetsRestored) customAssetLibrary.restoreHistorySnapshot(previousCustomAssets);
      return false;
    }
    // 工程文件刻意不保存弹窗 UI；读取/新建工程的快照没有 popups 时重置为本次会话空列表。
    if (popupPanelController.restoreSnapshot(snapshot.popups ?? { popups: [], nextId: 1 }) === false) {
      if (customAssetsRestored) customAssetLibrary.restoreHistorySnapshot(previousCustomAssets);
      return false;
    }

    // [DIY修复-工程名称历史恢复] 工程名不是画布 UI；只有历史快照显式带有它时才恢复，
    // 兼容旧快照与从工程 JSON 读取的无 projectMeta 数据。
    if (typeof snapshot?.projectMeta?.name === 'string' && snapshot.projectMeta.name.trim()) {
      currentProjectName = snapshot.projectMeta.name.trim();
      // 兼容只有名称的旧历史快照：不能因为旧快照缺少工程信息而抹掉作者、图标等已保存内容。
      if (Object.prototype.hasOwnProperty.call(snapshot.projectMeta, 'info')) {
        currentProjectInfo = normalizeProjectInfo(snapshot.projectMeta.info);
      }
      updateProjectFileUi();
    }

    // [DIY修复-历史恢复引用重新获取] 不再沿用恢复前的 Scene/图层对象，统一接收状态模块返回的新引用。
    sceneState = restored.sceneState;
    layerTreeState = restored.layerTreeState;
    activeNodeId = restored.activeNodeId;
    rehydrateSceneLocalAssetPreviews();
    layerDragState = null;
    editingLayerFolderId = null;
    canvasMove = null;
    fontResize = null;
    clearAlignmentGuides();

    const activeIndex = sceneManager.getScenes().findIndex((scene) => scene.id === restored.activeSceneId);
    scenePageIndex = Math.floor(Math.max(0, activeIndex) / 5);
    renderSceneSelector();
    renderSceneNodes();
    selectNode(activeNodeId);

    // [DIY修复-历史资源局部刷新] 原生/自定义目录不重绘；形状、按钮、文字只在自身快照变化时刷新。
    projectHistoryResourceRefresh.refresh({
      before: previousSnapshot,
      after: snapshot,
      activeFolder: activeResourceFolder,
    });
    // 局部资源刷新可能重绘左栏内容；最后统一恢复原页签，确保变量页不会因节点/资源恢复跳回控件页。
    variablePanelController.restoreViewState?.(leftPanelViewState);

    conditionEditorController.renderVariableReferences();
    conditionEditorController.renderAutocomplete();
    // 游标由 projectHistory.restoreAt 在本函数返回后才移动；此处不能重绘时间线，否则会短暂把旧游标当作当前状态。
    return true;
  } finally {
    historyRestoreInProgress = false;
  }
}

// [DIY新增-工程历史状态实例] 历史状态模块只接收快照回调；撤回/重做算法不放入 app.js。
let historyRestoreInProgress = false;
// [DIY修复-历史导航事件隔离] 历史项点击后的同一轮 DOM 焦点/重建事件不是新的工程修改。
let historyNavigationInProgress = false;
const projectHistory = createProjectHistory({
  capture: captureProjectHistorySnapshot,
  restore: restoreProjectHistorySnapshot,
  equals: (left, right) => JSON.stringify(normalizeProjectHistoryComparison(left)) === JSON.stringify(normalizeProjectHistoryComparison(right)),
  maxEntries: 100,
});

// [DIY历史缓存-回收时机] 只依据当前历史的初始快照、已执行记录和可重做记录回收。
// undo/redo 本身不会调用此函数，确保历史导航始终可恢复原贴图。
function pruneCustomAssetHistoryCache() {
  customAssetLibrary.pruneHistoryCache(projectHistory.getSnapshots());
}
// [DIY工程文件] 工程名、保存时间与脏状态属于浏览器会话；历史快照和本地资源绑定不写入工程 JSON。
// [DIY工程文件-新建基线] 新建工程只恢复制作器的空白初始快照；不会重载页面、不会丢失已绑定的本地资源许可。
const newProjectSnapshot = structuredClone(captureProjectHistorySnapshot());
/* [DIY停用-工程读取字体会话锁] 系统字体现由每次页面启动时的 systemFontStartupController 读取；工程文件选择和恢复不再创建字体读取会话。
let projectLoadFontReadSessionActive = false;
*/
let pendingProjectNeedsNativeResources = false;
let pendingProjectFontFallbacks = null;
let pendingNewProjectAfterSave = false;

function updateProjectFileUi() {
  if (elements.projectDisplayName) elements.projectDisplayName.textContent = currentProjectName;
  if (elements.projectSaveStatus) {
    elements.projectSaveStatus.textContent = projectDirty ? '未保存' : '已保存';
    elements.projectSaveStatus.classList.toggle('is-saved', !projectDirty);
  }
}

function markProjectDirty() {
  projectDirty = true;
  updateProjectFileUi();
}

function markProjectSaved() {
  projectHistory.markSaved();
  projectDirty = false;
  updateProjectFileUi();
  renderProjectHistoryList();
}

function showProjectFileMessage(message) {
  const text = String(message || '工程文件操作失败');
  if (!elements.projectFileMessageDialog?.showModal) {
    // 制作器界面未完整加载时不能退回浏览器原生 alert，避免被网页策略拦截。
    console.error(text);
    return;
  }
  elements.projectFileMessageText.textContent = text;
  if (!elements.projectFileMessageDialog.open) elements.projectFileMessageDialog.showModal();
}

// [DIY新增-工程名称校验] 统一按中文字符等效长度限制标题，首尾空白不会成为隐藏名称的一部分。
function normalizeProjectName(value) {
  return String(value ?? '').trim();
}

function getProjectNameLength(value) {
  return Array.from(String(value ?? '')).reduce((length, character) => (
    length + (/^[\u0000-\u00ff]$/u.test(character) ? 1 : 2)
  ), 0);
}

function getProjectNameError(value) {
  if (!value) return '工程名称不能为空。';
  if (getProjectNameLength(value) > 20) return '工程名称最多 10 个中文字符等效长度。';
  return '';
}

function setProjectNameMessage(message = '') {
  if (!elements.projectNameMessage) return;
  elements.projectNameMessage.textContent = message;
  elements.projectNameMessage.hidden = !message;
}

function openProjectNameDialog() {
  if (!elements.projectNameDialog?.showModal) return;
  pendingProjectNameHistoryBefore = captureProjectHistorySnapshot();
  elements.projectNameInput.value = currentProjectName;
  setProjectNameMessage();
  if (!elements.projectNameDialog.open) elements.projectNameDialog.showModal();
  elements.projectNameInput.focus();
  elements.projectNameInput.select();
}

function closeProjectNameDialog() {
  pendingProjectNameHistoryBefore = null;
  if (elements.projectNameDialog?.open) elements.projectNameDialog.close();
}

// [DIY新增-工程名称提交边界] 只有确认且名称实际变化时才写入历史；取消与无变化保存不污染时间线。
function saveProjectName() {
  const nextName = normalizeProjectName(elements.projectNameInput?.value);
  const error = getProjectNameError(nextName);
  if (error) {
    setProjectNameMessage(error);
    return false;
  }
  if (nextName === currentProjectName) {
    closeProjectNameDialog();
    return false;
  }
  const historyBefore = pendingProjectNameHistoryBefore ?? captureProjectHistorySnapshot();
  currentProjectName = nextName;
  updateProjectFileUi();
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `修改工程名称 ${nextName}` });
  closeProjectNameDialog();
  return true;
}

// [DIY工程信息编辑] 顶部工程名不再只改名称；与新建工程共享完整元数据表单，保存后才写工程历史。
let projectSettingsMode = 'edit';
let projectSettingsIconDataUrl = '';
// [DIY工程信息图标裁剪] 工程文件只保存裁剪压缩后的 80×70 PNG；原图只在当前弹窗会话中用于缩放与位移。
let projectSettingsSourceImage = null;
let projectSettingsSourceUrl = null;
let projectSettingsIconCrop = { zoom: 1, offsetX: 0, offsetY: 0 };
let projectSettingsPackageIdentifierUnlocked = false;

// [DIY包标识符] 新旧工程都在打开信息窗口时补齐 6 位秒级时间 ID；中间名允许为空，
// 仅在导出阶段才按规则补为 modpack，避免编辑工程信息时擅自改写用户输入。
function hydrateProjectSettingsPackageIdentifier(packageId = '') {
  const parsed = parseDllExportPackageIdentifier(ensureDllExportPackageIdentifier(packageId));
  elements.projectSettingsPackageMiddle.value = parsed.middle;
  elements.projectSettingsPackageSuffix.value = parsed.suffix;
  setProjectSettingsPackageIdentifierLocked(true);
  updateProjectSettingsPackageIdentifierWarning();
}

function readProjectSettingsPackageIdentifier() {
  const middle = String(elements.projectSettingsPackageMiddle.value ?? '').trim();
  const suffix = String(elements.projectSettingsPackageSuffix.value ?? '').trim();
  const parsed = parseDllExportPackageIdentifier(makeDllExportPackageIdentifier(middle, suffix));
  const error = parsed ? '' : '包标识符中间名只能使用英文字母或数字，ID 必须为 6 位英文字母或数字。';
  return Object.freeze({ error, value: error ? '' : makeDllExportPackageIdentifier(parsed.middle, parsed.suffix), parsed });
}

// [DIY包标识符-ID 锁] 锁仅控制输入，不写工程数据和历史；新建完成或重新打开窗口时始终恢复锁定。
function setProjectSettingsPackageIdentifierLocked(locked) {
  projectSettingsPackageIdentifierUnlocked = !locked;
  elements.projectSettingsPackageSuffix.disabled = locked;
  elements.projectSettingsPackageIdLock.textContent = locked ? '🔒' : '🔓';
  elements.projectSettingsPackageIdLock.title = locked ? '解除 ID 锁定' : '锁定 ID';
  elements.projectSettingsPackageIdLock.setAttribute('aria-label', locked ? '解除包唯一标识 ID 锁定' : '锁定包唯一标识 ID');
  elements.projectSettingsPackageIdLock.setAttribute('aria-pressed', String(!locked));
  elements.projectSettingsPackageIdWarning.hidden = locked;
}

function updateProjectSettingsPackageIdentifierWarning() {
  // 解锁时始终说明 ID 用途；是否实际改动不会阻止保存。
  elements.projectSettingsPackageIdWarning.hidden = !projectSettingsPackageIdentifierUnlocked;
}

function setProjectSettingsMessage(message = '') {
  elements.projectSettingsMessage.textContent = message;
  elements.projectSettingsMessage.hidden = !message;
}

function drawProjectSettingsIcon(dataUrl = '') {
  const canvas = elements.projectSettingsIconCanvas;
  if (!canvas) return;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!dataUrl) return;
  const image = new Image();
  image.onload = () => {
    const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  };
  image.src = dataUrl;
}

function releaseProjectSettingsSourceIcon() {
  if (projectSettingsSourceUrl) URL.revokeObjectURL(projectSettingsSourceUrl);
  projectSettingsSourceImage = null;
  projectSettingsSourceUrl = null;
  projectSettingsIconCrop = { zoom: 1, offsetX: 0, offsetY: 0 };
  elements.projectSettingsIconInput.value = '';
  elements.projectSettingsIconZoom.value = '1';
  elements.projectSettingsIconOffsetX.value = '0';
  elements.projectSettingsIconOffsetY.value = '0';
  elements.projectSettingsIconCrop.hidden = true;
}

function renderProjectSettingsIconCrop() {
  const canvas = elements.projectSettingsIconCanvas;
  if (!canvas) return;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!projectSettingsSourceImage) {
    elements.projectSettingsIconCrop.hidden = true;
    return;
  }
  const baseScale = Math.max(canvas.width / projectSettingsSourceImage.naturalWidth, canvas.height / projectSettingsSourceImage.naturalHeight);
  const scale = baseScale * projectSettingsIconCrop.zoom;
  const width = projectSettingsSourceImage.naturalWidth * scale;
  const height = projectSettingsSourceImage.naturalHeight * scale;
  const travelX = Math.max(0, (width - canvas.width) / 2);
  const travelY = Math.max(0, (height - canvas.height) / 2);
  const x = (canvas.width - width) / 2 + travelX * (projectSettingsIconCrop.offsetX / 100);
  const y = (canvas.height - height) / 2 + travelY * (projectSettingsIconCrop.offsetY / 100);
  context.drawImage(projectSettingsSourceImage, x, y, width, height);
  elements.projectSettingsIconCrop.hidden = false;
}

async function serializeProjectSettingsIcon() {
  if (!projectSettingsSourceImage) return projectSettingsIconDataUrl;
  const result = await window.PvzBetaDIYMaker.compressDllExportIconCanvas(elements.projectSettingsIconCanvas);
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(result.blob);
  });
}

function openProjectSettings(mode = 'edit') {
  if (!elements.projectSettingsDialog?.showModal) return;
  projectSettingsMode = mode;
  const isNew = mode === 'new';
  const info = isNew ? normalizeProjectInfo() : currentProjectInfo;
  elements.projectSettingsTitle.textContent = isNew ? '新建工程' : '工程信息';
  elements.projectSettingsSubtitle.textContent = isNew ? '填写工程与后续导出所需的基本信息' : '修改当前工程的信息';
  elements.saveProjectSettings.textContent = isNew ? '创建工程' : '保存';
  elements.projectSettingsName.value = isNew ? '未命名 DIY 包' : currentProjectName;
  elements.projectSettingsAuthor.value = info.author;
  elements.projectSettingsVersion.value = info.version === 'v0.0.1' ? '' : info.version;
  elements.projectSettingsDescription.value = info.description;
  releaseProjectSettingsSourceIcon();
  projectSettingsIconDataUrl = info.iconDataUrl;
  hydrateProjectSettingsPackageIdentifier(info.packageId);
  drawProjectSettingsIcon(projectSettingsIconDataUrl);
  setProjectSettingsMessage();
  if (!elements.projectSettingsDialog.open) elements.projectSettingsDialog.showModal();
  elements.projectSettingsName.focus();
  if (isNew) elements.projectSettingsName.select();
}

function closeProjectSettings() {
  releaseProjectSettingsSourceIcon();
  if (elements.projectSettingsDialog?.open) elements.projectSettingsDialog.close();
}

async function loadProjectSettingsIcon(file) {
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/iu.test(file.type) && !/\.(png|jpe?g|webp)$/iu.test(file.name)) {
    setProjectSettingsMessage('图标仅支持 PNG、JPEG 或 WebP 图片。');
    return;
  }
  try {
    releaseProjectSettingsSourceIcon();
    const url = URL.createObjectURL(file);
    projectSettingsSourceUrl = url;
    const image = new Image();
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
    projectSettingsSourceImage = image;
    projectSettingsIconDataUrl = '';
    renderProjectSettingsIconCrop();
    setProjectSettingsMessage();
  } catch (error) {
    releaseProjectSettingsSourceIcon();
    setProjectSettingsMessage(error?.message || '无法处理图标。');
  }
}

async function saveProjectSettings() {
  const name = normalizeProjectName(elements.projectSettingsName.value);
  const nameError = getProjectNameError(name);
  if (nameError) { setProjectSettingsMessage(nameError); return false; }
  const author = String(elements.projectSettingsAuthor.value ?? '').trim();
  if (window.PvzBetaDIYMaker.measureDllExportMetaLength(author) > 16) { setProjectSettingsMessage('作者最多 8 个中文字符等效长度。'); return false; }
  const packageIdentifier = readProjectSettingsPackageIdentifier();
  if (packageIdentifier.error) { setProjectSettingsMessage(packageIdentifier.error); return false; }
  let iconDataUrl;
  try {
    iconDataUrl = await serializeProjectSettingsIcon();
  } catch (error) {
    setProjectSettingsMessage(error?.message || '图标无法压缩。');
    return false;
  }
  const info = normalizeProjectInfo({
    author,
    packageId: packageIdentifier.value,
    version: elements.projectSettingsVersion.value,
    description: elements.projectSettingsDescription.value,
    iconDataUrl,
  });
  if (projectSettingsMode === 'new') {
    closeProjectSettings();
    createNewProject(info, name);
    projectHomeController.close();
    return true;
  }
  const before = captureProjectHistorySnapshot();
  currentProjectName = name;
  currentProjectInfo = info;
  updateProjectFileUi();
  // [DIY工程信息历史边界] 此窗口只提交内存中的工程信息；不得触发“保存工程”的文件选择。
  // 只有信息确实变化时，统一历史系统才会写入“修改工程信息”并标记工程未保存。
  recordProjectHistoryFromSnapshot(before, { historyLabel: `修改工程信息 ${name}` });
  closeProjectSettings();
  return true;
}

async function saveCurrentProject(preselectedDestination = null) {
  try {
    // [DIY修复-工程名与文件名分离] 仅把工程名作为建议文件名；用户在系统窗口选择的
    // 文件名只用于写入目标，绝不能反向改写工程 JSON 的 meta.name 或顶部显示。
    const fileName = ensureProjectFileName(currentProjectName) ?? ensureProjectFileName('未命名 DIY 包');
    // 在点击“保存工程”的手势内优先打开系统另存为窗口，保证用户可以选择目录与最终文件名。
    const destination = preselectedDestination ?? await chooseProjectSaveDestination(fileName);
    if (!destination) {
      pendingNewProjectAfterSave = false;
      return false;
    }
    const selectedFileName = ensureProjectFileName(destination.handle?.name ?? fileName) ?? fileName;
    const projectDocument = await buildProjectDocument({
      snapshot: captureProjectHistorySnapshot(),
      customAssetLibrary,
      customFontLibrary,
      name: currentProjectName,
      projectInfo: currentProjectInfo,
      createdAt: currentProjectCreatedAt,
    });
    if (destination.handle) await writeProjectDocument(destination.handle, projectDocument);
    else downloadProjectDocument(projectDocument, selectedFileName);
    currentProjectFileHandle = destination.handle ?? null;
    // [DIY工程主页-下载保存缓存] 普通下载没有 FileSystemHandle，也必须缓存 JSON，
    // 否则重启浏览器后“最近工程”会错误显示为空。
    await saveRecentProject({
      handle: currentProjectFileHandle,
      name: projectDocument.meta.name,
      createdAt: projectDocument.meta.createdAt,
      projectDocument,
    });
    currentProjectCreatedAt = projectDocument.meta.createdAt;
    markProjectSaved();
    if (pendingNewProjectAfterSave) {
      pendingNewProjectAfterSave = false;
      openProjectSettings('new');
    }
    return true;
  } catch (error) {
    pendingNewProjectAfterSave = false;
    showProjectFileMessage(`保存工程失败：${error?.message || '未知错误'}`);
    return false;
  }
}

async function chooseProjectSaveDestination(fileName) {
  // File System Access API 可在 Chrome/Edge 调起系统“另存为”。不支持时保留普通下载作为兼容后备。
  if (typeof window.showSaveFilePicker !== 'function') return { handle: null };
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: fileName,
      types: [{
        description: 'DIY Pack Maker 工程',
        // Chromium 对 picker 的筛选扩展名限制为 16 个字符；实际建议文件名仍完整保留专用后缀。
        accept: { 'application/json': ['.json'] },
      }],
    });
    return { handle };
  } catch (error) {
    if (error?.name === 'AbortError') return null;
    throw new Error(`无法选择保存位置：${error?.message || '未知错误'}`);
  }
}

// [DIY工程主页-读取工程] Chrome/Edge 优先取得可持久化文件句柄，才能在主页一键再次读取；
// 不支持该 API 时保留普通 input 文件选择，工程读取本身不受影响。
async function openProjectPicker() {
  if (typeof window.showOpenFilePicker !== 'function') {
    pendingProjectFileHandle = null;
    elements.projectFileInput.value = '';
    elements.projectFileInput.click();
    return;
  }
  try {
    const [handle] = await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: 'DIY Pack Maker 工程', accept: { 'application/json': ['.json'] } }],
    });
    if (!handle) return;
    pendingProjectFileHandle = handle;
    void requestProjectLoad(await handle.getFile());
  } catch (error) {
    if (error?.name !== 'AbortError') showProjectFileMessage(`无法选择工程文件：${error?.message || '未知错误'}`);
  }
}

function createNewProject(projectInfo = null, projectName = '未命名 DIY 包') {
  const previousSnapshot = captureProjectHistorySnapshot();
  let assetTransaction = null;
  try {
    assetTransaction = customAssetLibrary.applyProjectAssetStage({ assets: [], nextId: 1 });
    if (restoreProjectHistorySnapshot(structuredClone(newProjectSnapshot)) === false) throw new Error('无法恢复空白工程');
    assetTransaction.commit();
    currentProjectName = normalizeProjectName(projectName) || '未命名 DIY 包';
    currentProjectCreatedAt = new Date().toISOString();
    currentProjectInfo = normalizeProjectInfo(projectInfo);
    currentProjectFileHandle = null;
    projectHistory.reset();
    pruneCustomAssetHistoryCache();
    projectDirty = false;
    updateProjectFileUi();
    renderProjectHistoryList();
    if (elements.projectNewConfirmDialog.open) elements.projectNewConfirmDialog.close();
    return true;
  } catch (error) {
    assetTransaction?.rollback();
    restoreProjectHistorySnapshot(previousSnapshot);
    showProjectFileMessage(`新建工程失败：${error?.message || '未知错误'}`);
    return false;
  }
}

function requestNewProject() {
  const hasUnsavedEdits = projectDirty && projectHistory.getState().total > 0;
  if (hasUnsavedEdits && elements.projectNewConfirmDialog?.showModal) {
    elements.projectNewConfirmDialog.showModal();
    return;
  }
  openProjectSettings('new');
}

function replaceMissingProjectFonts(project, fallbacks) {
  if (!fallbacks?.size) return project;
  const copy = structuredClone(project);
  const visit = (value) => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!value || typeof value !== 'object') return;
    if (typeof value.family === 'string' && fallbacks.has(value.family)) {
      value.family = fallbacks.get(value.family);
      value.fontResourceId = null;
    }
    Object.values(value).forEach(visit);
  };
  visit(copy);
  return copy;
}

function selectProjectSystemFallback() {
  const families = projectFontResolver.getSystemCatalog().families.map((entry) => typeof entry === 'string' ? entry : entry.family);
  return families.find((family) => ['Microsoft YaHei', 'Segoe UI', 'Arial', 'SimSun'].includes(family)) || families[0] || 'Arial';
}

// [DIY工程读取进度] 仅说明当前恢复阶段；等待用户补齐字体或原生资源时必须关闭，避免遮挡后续选择窗口。
function showProjectLoadProgress(percent = 0, stage = '正在准备读取…', detail = '工程尚未替换。') {
  const dialog = elements.projectLoadProgressDialog;
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  updateProjectLoadProgress(percent, stage, detail);
}

function updateProjectLoadProgress(percent, stage, detail) {
  const safePercent = Math.max(0, Math.min(100, Number(percent) || 0));
  if (elements.projectLoadProgressBar) elements.projectLoadProgressBar.style.width = `${safePercent}%`;
  const track = elements.projectLoadProgressBar?.parentElement;
  if (track) track.setAttribute('aria-valuenow', String(safePercent));
  if (elements.projectLoadProgressStage) elements.projectLoadProgressStage.textContent = stage;
  if (elements.projectLoadProgressDetail) elements.projectLoadProgressDetail.textContent = detail;
}

function closeProjectLoadProgress() {
  if (elements.projectLoadProgressDialog?.open) elements.projectLoadProgressDialog.close();
}

async function applyProjectFile(file) {
  const fontFallbacks = arguments[1] ?? null;
  let prepared;
  try {
    showProjectLoadProgress(70, '正在准备恢复工程', '正在重新校验工程快照与自定义资源。');
    prepared = await readProjectFile(file, customAssetLibrary, customFontLibrary);
  } catch (error) {
    closeProjectLoadProgress();
    showProjectFileMessage(`无法读取工程：${error?.message || '工程文件无效'}`);
    return false;
  }

  // 先完成文件、版本、结构、图片字节与引用的预检；再替换资源并恢复快照。任一步失败立即回滚。
  const previousSnapshot = captureProjectHistorySnapshot();
  const previousName = currentProjectName;
  const previousCreatedAt = currentProjectCreatedAt;
  const previousInfo = currentProjectInfo;
  let assetTransaction = null;
  try {
    updateProjectLoadProgress(78, '正在恢复自定义资源', '正在恢复自定义贴图、形状和字体数据。');
    assetTransaction = customAssetLibrary.applyProjectAssetStage(prepared.stage);
    const projectSnapshot = replaceMissingProjectFonts(prepared.document.project, fontFallbacks);
    const hydratedSnapshot = await hydrateProjectResourceUrls(projectSnapshot, {
      customAssetLibrary,
      resolveNativeImage: async (resourceId) => {
        const catalogEntry = findDDImage(resourceId);
        const preview = catalogEntry && boundResources ? await loadPreviewForDDImage(catalogEntry, boundResources) : null;
        if (!preview) return null;
        return { objectUrl: preview.objectUrl, ownsObjectUrl: true };
      },
      revokeNativeImage: (objectUrl) => URL.revokeObjectURL(objectUrl),
    });
    updateProjectLoadProgress(86, '正在恢复场景与控件', '正在恢复场景、图层、变量、按钮、文字和关卡。');
    if (restoreProjectHistorySnapshot(hydratedSnapshot) === false) throw new Error('工程数据无法完整恢复');
    assetTransaction.commit();
    currentProjectName = prepared.name;
    currentProjectCreatedAt = String(prepared.document.meta.createdAt || new Date().toISOString());
    currentProjectInfo = prepared.projectInfo;
    currentProjectFileHandle = pendingProjectFileHandle;
    pendingProjectFileHandle = null;
    await saveRecentProject({
      handle: currentProjectFileHandle,
      name: currentProjectName,
      createdAt: currentProjectCreatedAt,
      projectDocument: prepared.document,
    });
    // 原生贴图目录仍由用户已绑定的 resources.xml/images 持有，读取工程不得重建它；只刷新项目自带资源与计数。
    if (activeResourceFolder === 'custom') renderCustomImageFolder();
    else if (activeResourceFolder === 'images') renderImageFolder();
    else if (activeResourceFolder === 'root') updateProjectHistoryResourceRootSummary('root');
    // 工程 JSON 不保存 blob 预览地址。原生贴图已绑定时必须重新由 DDImage 地址解析完再结束读取，不能留下空白占位。
    if (boundResources && collectProjectNativeImageReferences(projectSnapshot).length) {
      updateProjectLoadProgress(92, '正在解析原生贴图', '正在使用当前已绑定的游戏资源重建原生贴图预览。');
      await refreshSceneDDImages();
    }
    // 原生预览补回会写入临时 Object URL。必须等它完成后才建立工程历史基线，
    // 否则下一次普通点击会把纯预览刷新误判为用户修改并显示“未保存”。
    projectHistory.reset({ markSaved: true });
    pruneCustomAssetHistoryCache();
    projectDirty = false;
    updateProjectFileUi();
    renderProjectHistoryList();
    // 从欢迎页读取成功后才关闭欢迎页；解析、字体或资源校验失败时仍保留入口以便改选工程。
    projectHomeController.close();
    updateProjectLoadProgress(100, '工程读取完成', '场景、控件、变量与资源目录已刷新。');
    closeProjectLoadProgress();
    return true;
  } catch (error) {
    try {
      assetTransaction?.rollback();
      restoreProjectHistorySnapshot(previousSnapshot);
    } catch {
      // 保持原始错误提示；前一份快照仍是恢复失败时唯一可靠的回退目标。
    }
    currentProjectName = previousName;
    currentProjectCreatedAt = previousCreatedAt;
    currentProjectInfo = previousInfo;
    pendingProjectFileHandle = null;
    updateProjectFileUi();
    closeProjectLoadProgress();
    showProjectFileMessage(`读取工程失败，当前工程未被替换：${error?.message || '未知错误'}`);
    return false;
  }
}

function collectProjectNativeImageReferences(project) {
  const references = new Map();
  const visit = (value, key = '') => {
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry));
      return;
    }
    if (!value || typeof value !== 'object') return;
    Object.entries(value).forEach(([entryKey, entry]) => {
      if ((entryKey === 'ddImage' || entryKey === 'resourceId') && typeof entry === 'string') {
        const catalogEntry = findDDImage(entry);
        if (catalogEntry) references.set(catalogEntry.address, catalogEntry);
      }
      visit(entry, entryKey);
    });
  };
  visit(project);
  return [...references.values()];
}

function continueProjectLoad(file, fontFallbacks = null) {
  if (!file) return;
  pendingProjectFile = file;
  pendingProjectFontFallbacks = fontFallbacks;
  const hasUnsavedEdits = projectDirty && projectHistory.getState().total > 0;
  if (hasUnsavedEdits && elements.projectLoadConfirmDialog?.showModal) {
    closeProjectLoadProgress();
    elements.projectLoadConfirmDialog.showModal();
    return;
  }
  void applyPendingProjectLoad();
}

/* [DIY停用-工程读取阶段系统字体请求] 旧版在读取工程流程中调用 beginProjectLoadFontRead，并依赖文件选择器用户激活；这会与页面启动字体读取形成重复授权入口，完整旧实现保留如下。
async function requestProjectLoad(file, { refreshSystemFonts = false } = {}) {
  if (!file) return;
  // [DIY工程字体-读取阶段锁] 只有文件已选中并正式进入工程读取进度时才加锁；资源绑定后的恢复调用不重新读取系统字体。
  if (refreshSystemFonts && projectLoadFontReadSessionActive) return;
  if (refreshSystemFonts) projectLoadFontReadSessionActive = true;
  let systemFontCatalogPromise = null;
  try {
    showProjectLoadProgress(8, '正在读取工程文件', '正在解析所选 JSON，当前工程不会被替换。');
    updateProjectLoadProgress(28, '正在校验工程结构', '正在校验工程格式、版本、字段与引用。');
    // [DIY工程字体-仅在选中文件后读取] 第一次按钮 click 只打开文件选择器；文件选中后在进度阶段同步发起唯一一次系统字体读取。
    updateProjectLoadProgress(42, refreshSystemFonts ? '正在读取系统字体' : '正在复用系统字体目录', refreshSystemFonts ? '正在读取浏览器允许访问的系统字体目录；本次工程读取只请求一次。' : '继续恢复工程时复用此前取得的系统字体目录，不重复请求授权。');
    if (refreshSystemFonts) {
      // 必须在 change 事件同步进入本函数、且任何 await 之前发起，保留文件选择操作带来的用户激活。
      const fontReadAttempt = projectFontResolver.beginProjectLoadFontRead((catalog) => {
        replaceFontFamilyOptions(catalog.families);
      });
      systemFontCatalogPromise = fontReadAttempt?.promise ?? null;
    }
    let inspected;
    try {
      inspected = await inspectProjectFile(file);
    } catch (error) {
      closeProjectLoadProgress();
      showProjectFileMessage(`无法读取工程：${error?.message || '工程文件无效'}`);
      return;
    }
    let fontReferences;
    let missingFonts;
    try {
      fontReferences = customFontLibrary.validateProjectFonts(inspected.document.customFonts ?? []);
      // [DIY工程字体-等待进度阶段发起的读取] 仅等待选中文件后启动的唯一 Promise；本函数及资源绑定重入路径绝不再次调用 queryLocalFonts。
      if (systemFontCatalogPromise) await systemFontCatalogPromise;
      updateProjectLoadProgress(56, '正在检查字体', '正在比对工程引用的系统字体与自定义字体。');
      const project = projectFontResolver.preferSystemFonts(inspected.document.project);
      inspected = { ...inspected, document: { ...inspected.document, project } };
      missingFonts = projectFontResolver.findMissing(project, fontReferences);
    } catch (error) {
      closeProjectLoadProgress();
      showProjectFileMessage(`无法读取工程：${error?.message || '字体数据无效'}`);
      return;
    }
    if (missingFonts.length) {
      closeProjectLoadProgress();
      pendingProjectFontLoad = { file, document: inspected.document, fontReferences, missingFonts };
      renderProjectFontMissingDialog();
      if (!elements.projectFontMissingDialog.open) elements.projectFontMissingDialog.showModal();
      return;
    }
    continueProjectLoadAfterFontCheck(file, inspected.document);
  } finally {
    // [DIY工程字体-读取会话释放] 本次选中文件触发的字体检查结束后释放锁；资源绑定恢复调用不会开启新读取会话。
    if (systemFontCatalogPromise) projectFontResolver.finishProjectLoadFontRead(systemFontCatalogPromise);
    if (refreshSystemFonts) projectLoadFontReadSessionActive = false;
  }
}

*/
// [DIY调整-工程读取复用页面字体目录] 工程读取只使用网页启动时已读取并缓存的系统字体目录，不再调用 queryLocalFonts。
async function requestProjectLoad(file) {
  if (!file) return;
  showProjectLoadProgress(8, '正在读取工程文件', '正在解析所选 JSON，当前工程不会被替换。');
  updateProjectLoadProgress(28, '正在校验工程结构', '正在校验工程格式、版本、字段与引用。');
  let inspected;
  try {
    inspected = await inspectProjectFile(file);
  } catch (error) {
    closeProjectLoadProgress();
    showProjectFileMessage(`无法读取工程：${error?.message || '工程文件无效'}`);
    return;
  }

  let fontReferences;
  let missingFonts;
  try {
    fontReferences = customFontLibrary.validateProjectFonts(inspected.document.customFonts ?? []);
    const fontCatalog = projectFontResolver.getSystemCatalog();
    const systemFontCount = Array.isArray(fontCatalog?.families) ? fontCatalog.families.length : 0;
    updateProjectLoadProgress(
      42,
      '正在检查系统字体目录',
      fontCatalog?.source === 'system'
        ? `正在使用网页打开时读取的 ${systemFontCount} 个系统字体家族。`
        : '本次启动未获得系统字体访问权限，正在使用常见字体列表。',
    );
    updateProjectLoadProgress(56, '正在检查字体', '正在比对工程引用的系统字体与自定义字体。');
    const project = projectFontResolver.preferSystemFonts(inspected.document.project);
    inspected = { ...inspected, document: { ...inspected.document, project } };
    missingFonts = projectFontResolver.findMissing(project, fontReferences);
  } catch (error) {
    closeProjectLoadProgress();
    showProjectFileMessage(`无法读取工程：${error?.message || '字体数据无效'}`);
    return;
  }
  if (missingFonts.length) {
    closeProjectLoadProgress();
    pendingProjectFontLoad = { file, document: inspected.document, fontReferences, missingFonts };
    renderProjectFontMissingDialog();
    if (!elements.projectFontMissingDialog.open) elements.projectFontMissingDialog.showModal();
    return;
  }
  continueProjectLoadAfterFontCheck(file, inspected.document);
}

function continueProjectLoadAfterFontCheck(file, projectDocument, fontFallbacks = null) {
  showProjectLoadProgress(62, '正在检查原生贴图', '正在确认工程引用的原生贴图资源是否已绑定。');
  const nativeReferences = collectProjectNativeImageReferences(projectDocument.project);
  const missingNativeReferences = nativeReferences.filter((entry) => !boundResources?.manifest?.has(entry.name));
  if (nativeReferences.length && (!boundResources || missingNativeReferences.length)) {
    pendingProjectFile = file;
    pendingProjectFontFallbacks = fontFallbacks;
    pendingProjectNeedsNativeResources = true;
    const preview = nativeReferences.slice(0, 3).map((entry) => entry.name).join('、');
    const extra = nativeReferences.length > 3 ? ` 等 ${nativeReferences.length} 个` : '';
    const bindingHint = missingNativeReferences.length
      ? '当前绑定的 resources.xml 不包含这些原生贴图，请重新选择对应游戏版本的 resources.xml 和 images 文件夹。'
      : '请先选择 resources.xml 和 images 文件夹。';
    closeProjectLoadProgress();
    showResourceDialog(`该工程使用原生贴图（${preview}${extra}）。${bindingHint} 绑定成功后会继续读取工程。`);
    return;
  }
  pendingProjectNeedsNativeResources = false;
  continueProjectLoad(file, fontFallbacks);
}

function renderProjectFontMissingDialog() {
  const pending = pendingProjectFontLoad;
  if (!pending) return;
  elements.projectFontMissingList.replaceChildren();
  pending.missingFonts.forEach((font, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `project-font-missing-row${pendingProjectFontRequirement?.family === font.family ? ' is-selected' : ''}`;
    row.dataset.projectFontIndex = String(index);
    row.innerHTML = `<b>${escapeHtml(font.family)}</b><small>${escapeHtml(font.sourcePath)}</small>`;
    elements.projectFontMissingList.append(row);
  });
  elements.projectFontMissingHint.textContent = projectFontResolver.getSystemCatalog().source === 'system'
    ? '可选择字体目录自动匹配已记录路径的字体；也可选中一项后手动选择字体文件。'
    : '浏览器未授予完整系统字体目录权限；请手动补齐缺失字体，或使用系统替代字体。';
}

async function resolveProjectFontsFromDirectory(files) {
  const pending = pendingProjectFontLoad;
  if (!pending) return;
  const folder = Array.from(files || []).find((file) => file.webkitRelativePath)?.webkitRelativePath?.split('/')[0] || '已选择字体目录';
  await projectFontResolver.loadReferencesFromDirectory(pending.missingFonts, files, { label: folder });
  pending.missingFonts = projectFontResolver.findMissing(pending.document.project, pending.fontReferences);
  if (pending.missingFonts.length) { renderProjectFontMissingDialog(); return; }
  elements.projectFontMissingDialog.close();
  const resolved = pending;
  pendingProjectFontLoad = null;
  continueProjectLoadAfterFontCheck(resolved.file, resolved.document);
}

async function resolveProjectFontFromFile(file) {
  const pending = pendingProjectFontLoad;
  const requirement = pendingProjectFontRequirement;
  if (!pending || !requirement || !file) return;
  await projectFontResolver.loadReferenceFromFile(requirement, file);
  pendingProjectFontRequirement = null;
  pending.missingFonts = projectFontResolver.findMissing(pending.document.project, pending.fontReferences);
  if (pending.missingFonts.length) { renderProjectFontMissingDialog(); return; }
  elements.projectFontMissingDialog.close();
  const resolved = pending;
  pendingProjectFontLoad = null;
  continueProjectLoadAfterFontCheck(resolved.file, resolved.document);
}

async function applyPendingProjectLoad() {
  const file = pendingProjectFile;
  const fontFallbacks = pendingProjectFontFallbacks;
  pendingProjectFile = null;
  pendingProjectFontFallbacks = null;
  if (elements.projectLoadConfirmDialog?.open) elements.projectLoadConfirmDialog.close();
  if (file) await applyProjectFile(file, fontFallbacks);
}

// [DIY新增-工程历史对象名称] 画布节点按实际控件类型记录，才能让“动作色 + 对象色”准确反映操作内容。
function getProjectHistoryNodeSubject(node) {
  if (node?.type === '图片') return '贴图';
  if (node?.type === '按钮') return '按钮';
  if (node?.type === '文字') return '文字';
  return '节点';
}

// [DIY新增-工程历史动作命名] 从状态差异生成面向用户的简短操作名称，不依赖 DOM 标签文本。
function describeProjectHistoryAction(before, after, event) {
  if (event?.historyLabel) return String(event.historyLabel);
  if (before.projectMeta?.name !== after.projectMeta?.name) return `修改工程名称 ${after.projectMeta?.name || ''}`.trim();
  const oldScenes = before.scenes.scenes;
  const newScenes = after.scenes.scenes;
  const oldSceneIds = new Set(oldScenes.map((scene) => scene.id));
  const newSceneIds = new Set(newScenes.map((scene) => scene.id));
  const addedScenes = newScenes.filter((scene) => !oldSceneIds.has(scene.id));
  if (addedScenes.length > 1) return `批量新增场景 ${addedScenes.length} 个`;
  if (addedScenes.length === 1) return `新增场景 ${addedScenes[0].name}`;
  const removedScene = oldScenes.find((scene) => !newSceneIds.has(scene.id));
  if (removedScene) return `删除场景 ${removedScene.name}`;
  const renamedScene = newScenes.find((scene) => oldScenes.find((old) => old.id === scene.id)?.name !== scene.name);
  if (renamedScene) return `重命名场景 ${renamedScene.name}`;
  if (before.scenes.defaultSceneId !== after.scenes.defaultSceneId) {
    return `设置默认场景 ${newScenes.find((scene) => scene.id === after.scenes.defaultSceneId)?.name || ''}`.trim();
  }

  for (const scope of ['Save', 'Data', 'Config']) {
    const oldEntries = before.variables.scopes[scope] || [];
    const newEntries = after.variables.scopes[scope] || [];
    const oldById = new Map(oldEntries.map((entry) => [entry.id, entry]));
    const newById = new Map(newEntries.map((entry) => [entry.id, entry]));
    const addedEntries = newEntries.filter((entry) => !oldById.has(entry.id));
    if (addedEntries.length > 1) return `批量新增变量 ${scope} ${addedEntries.length} 个`;
    if (addedEntries.length === 1) return `新增变量 ${scope}.${addedEntries[0].name}`;
    const removed = oldEntries.find((entry) => !newById.has(entry.id));
    if (removed) return `删除变量 ${scope}.${removed.name}`;
    if (scope === 'Config' && oldEntries.map((entry) => entry.id).join('\u0000') !== newEntries.map((entry) => entry.id).join('\u0000')) {
      const moved = newEntries.find((entry, index) => oldEntries[index]?.id !== entry.id);
      return `调整变量顺序 Config.${moved?.name || ''}`.trim();
    }
    const changed = newEntries.find((entry) => JSON.stringify(oldById.get(entry.id)) !== JSON.stringify(entry));
    if (changed) return `修改变量 ${scope}.${changed.name}`;
  }

  const oldScenesById = new Map(oldScenes.map((scene) => [scene.id, scene]));
  for (const scene of newScenes) {
    const previous = oldScenesById.get(scene.id);
    if (!previous) continue;
    const oldNodes = new Map(previous.nodes.map((node) => [node.id, node]));
    const newNodes = new Map(scene.nodes.map((node) => [node.id, node]));
    const added = scene.nodes.find((node) => !oldNodes.has(node.id));
    if (added) return `新增${getProjectHistoryNodeSubject(added)} ${added.name}`;
    const removed = previous.nodes.find((node) => !newNodes.has(node.id));
    if (removed) return `删除${getProjectHistoryNodeSubject(removed)} ${removed.name}`;
    for (const node of scene.nodes) {
      const oldNode = oldNodes.get(node.id);
      if (!oldNode) continue;
      const subject = getProjectHistoryNodeSubject(node);
      if (oldNode.name !== node.name) return `修改${subject}名称 ${node.name}`;
      if (oldNode.x !== node.x || oldNode.y !== node.y) return `移动${subject} ${node.name}`;
      if (oldNode.width !== node.width || oldNode.height !== node.height || oldNode.scaleX !== node.scaleX || oldNode.scaleY !== node.scaleY) return `调整${subject}尺寸 ${node.name}`;
      if (oldNode.locked !== node.locked) return `${node.locked ? '锁定' : '解锁'}${subject} ${node.name}`;
      if (oldNode.visibleCondition !== node.visibleCondition || oldNode.disabledCondition !== node.disabledCondition) return `修改${subject}条件 ${node.name}`;
      if (JSON.stringify(oldNode) !== JSON.stringify(node)) return `修改${subject} ${node.name}`;
    }
    if (JSON.stringify(previous.layerTree) !== JSON.stringify(scene.layerTree)) {
      const countFolders = (tree) => (tree || []).reduce((sum, entry) => sum + (entry.kind === 'folder' ? 1 + countFolders(entry.children) : 0), 0);
      const beforeCount = countFolders(previous.layerTree.children);
      const afterCount = countFolders(scene.layerTree.children);
      return afterCount > beforeCount ? '新增文件夹' : (afterCount < beforeCount ? '删除文件夹' : '调整图层');
    }
  }
  if (JSON.stringify(before.buttonComponents) !== JSON.stringify(after.buttonComponents)) {
    const oldItems = before.buttonComponents.components || [];
    const newItems = after.buttonComponents.components || [];
    const oldIds = new Set(oldItems.map((item) => item.id));
    const newIds = new Set(newItems.map((item) => item.id));
    const added = newItems.find((item) => !oldIds.has(item.id));
    const removed = oldItems.find((item) => !newIds.has(item.id));
    if (added) return `新增按钮 ${added.name}`;
    if (removed) return `删除按钮 ${removed.name}`;
    return `修改按钮参数 ${newItems.find((item) => JSON.stringify(oldItems.find((old) => old.id === item.id)) !== JSON.stringify(item))?.name || ''}`.trim();
  }
  if (JSON.stringify(before.fontComponents) !== JSON.stringify(after.fontComponents)) {
    const oldItems = before.fontComponents.components || [];
    const newItems = after.fontComponents.components || [];
    const oldIds = new Set(oldItems.map((item) => item.id));
    const newIds = new Set(newItems.map((item) => item.id));
    const added = newItems.find((item) => !oldIds.has(item.id));
    const removed = oldItems.find((item) => !newIds.has(item.id));
    if (added) return `新增文字 ${added.name}`;
    if (removed) return `删除文字 ${removed.name}`;
    return `修改文字参数 ${newItems.find((item) => JSON.stringify(oldItems.find((old) => old.id === item.id)) !== JSON.stringify(item))?.name || ''}`.trim();
  }
  if (JSON.stringify(before.shapeAssets) !== JSON.stringify(after.shapeAssets)) {
    const oldItems = before.shapeAssets.assets || [];
    const newItems = after.shapeAssets.assets || [];
    const oldIds = new Set(oldItems.map((item) => item.id));
    const newIds = new Set(newItems.map((item) => item.id));
    const added = newItems.find((item) => !oldIds.has(item.id));
    const removed = oldItems.find((item) => !newIds.has(item.id));
    if (added) return `新增贴图 ${added.name}`;
    if (removed) return `删除贴图 ${removed.name}`;
    return `修改贴图参数 ${newItems.find((item) => JSON.stringify(oldItems.find((old) => old.id === item.id)) !== JSON.stringify(item))?.name || ''}`.trim();
  }
  if (JSON.stringify(before.popups?.popups) !== JSON.stringify(after.popups?.popups)) {
    const oldItems = before.popups?.popups || [];
    const newItems = after.popups?.popups || [];
    const oldIds = new Set(oldItems.map((item) => item.id));
    const newIds = new Set(newItems.map((item) => item.id));
    const added = newItems.find((item) => !oldIds.has(item.id));
    const removed = oldItems.find((item) => !newIds.has(item.id));
    if (added) return `新增弹窗 ${added.name}`;
    if (removed) return `删除弹窗 ${removed.name}`;
    const changed = newItems.find((item) => JSON.stringify(oldItems.find((old) => old.id === item.id)) !== JSON.stringify(item));
    return `修改弹窗 ${changed?.name || ''}`.trim();
  }
  if (JSON.stringify(before.customAssets?.assetIds) !== JSON.stringify(after.customAssets?.assetIds)) {
    const oldIds = new Set(before.customAssets?.assetIds || []);
    const newIds = new Set(after.customAssets?.assetIds || []);
    const addedId = (after.customAssets?.assetIds || []).find((assetId) => !oldIds.has(assetId));
    const removedId = (before.customAssets?.assetIds || []).find((assetId) => !newIds.has(assetId));
    const getCustomAssetName = (assetId) => customAssetLibrary.get(String(assetId))?.name || String(assetId);
    if (addedId) return `新增贴图 ${getCustomAssetName(addedId)}`;
    if (removedId) return `删除贴图 ${getCustomAssetName(removedId)}`;
    return '修改自定义贴图';
  }
  if (JSON.stringify(before.levels?.levels) !== JSON.stringify(after.levels?.levels)) {
    const oldLevels = before.levels?.levels || [];
    const newLevels = after.levels?.levels || [];
    const oldById = new Map(oldLevels.map((level) => [level.id, level]));
    const newById = new Map(newLevels.map((level) => [level.id, level]));
    const added = newLevels.find((level) => !oldById.has(level.id));
    const removed = oldLevels.find((level) => !newById.has(level.id));
    if (added) return `新增关卡 ${added.name}`;
    if (removed) return `删除关卡 ${removed.name}`;
    const changed = newLevels.find((level) => JSON.stringify(oldById.get(level.id)) !== JSON.stringify(level));
    if (changed) {
      const previous = oldById.get(changed.id);
      if (JSON.stringify(previous?.victoryActions || []) !== JSON.stringify(changed.victoryActions || [])) {
        return `修改关卡胜利变量 ${changed.name}`;
      }
      return `修改关卡 ${changed.name}`;
    }
  }
  const target = event?.target;
  if (target?.id === 'addLayerFolder') return '新增文件夹';
  return '修改工程';
}

// [DIY新增-异步工程操作历史提交] 供按钮资源解析等异步确认流程在真正写入模型后提交快照。
function recordProjectHistoryFromSnapshot(before, event = null) {
  // [DIY按钮动作-历史事务] 动作窗口内可继续打开变量编辑器；此时所有修改都属于局部草稿，不能提前写入画布时间线。
  if (!before || historyRestoreInProgress || historyNavigationInProgress || buttonActionSession) return false;
  // 从历史旧状态继续编辑时，projectHistory 的游标已由点击/撤回直接定位；
  // record 会按该游标自然截断后续分支，不能再用画布快照反推游标。
  const after = captureProjectHistorySnapshot();
  const recorded = projectHistory.record(describeProjectHistoryAction(before, after, event), after);
  if (recorded) {
    // record() 可能截断当前游标之后的重做分支；此时才允许资源缓存释放不可达贴图。
    pruneCustomAssetHistoryCache();
    markProjectDirty();
    renderProjectHistoryList();
  }
  return recorded;
}

// [DIY新增-工程历史文案拆分] “动作+对象”作为一个语义短语着色（如“删除图层”），具体名称保留默认字色。
function getProjectHistoryLabelParts(label, initial = false) {
  const value = String(label || '').trim();
  if (initial) return { operation: '', operationKind: 'initial', subject: '', subjectKind: 'initial', detail: value || '初始状态' };
  const operations = [
    ['批量新增', 'add'], ['设置默认', 'default'], ['重命名', 'rename'], ['调整', 'adjust'],
    ['新增', 'add'], ['删除', 'delete'], ['移动', 'move'], ['锁定', 'lock'], ['解锁', 'unlock'], ['修改', 'edit'],
  ];
  const subjects = [
    ['文件夹', 'folder'], ['场景', 'scene'], ['关卡', 'level'], ['弹窗', 'popup'], ['变量', 'variable'], ['图层', 'layer'],
    ['贴图', 'image'], ['按钮', 'button'], ['文字', 'text'], ['节点', 'node'], ['工程', 'project'],
  ];
  const [operation = '', operationKind = 'edit'] = operations.find(([prefix]) => value.startsWith(prefix)) || [];
  const rest = operation ? value.slice(operation.length) : value;
  const [subject = '', subjectKind = 'project'] = subjects.find(([prefix]) => rest.startsWith(prefix)) || [];
  return {
    operation,
    operationKind,
    subject,
    subjectKind,
    detail: subject ? rest.slice(subject.length) : rest,
  };
}

// 保留统一动作分类入口，供数据属性及静态检查使用。
function getProjectHistoryActionKind(label, initial = false) {
  return getProjectHistoryLabelParts(label, initial).operationKind;
}

function getProjectHistoryActionPrefix(label, initial = false) {
  const { operation, subject } = getProjectHistoryLabelParts(label, initial);
  return `${operation}${subject}`;
}

// [DIY新增-工程历史列表渲染] 最新操作置顶，并高亮当前快照对应记录。
function renderProjectHistoryList() {
  if (!elements.projectHistoryList) return;
  const entries = projectHistory.getTimeline();
  if (!entries.length) {
    elements.projectHistoryList.innerHTML = '<p class="project-history-empty">暂无工程记录</p>';
    return;
  }
  elements.projectHistoryList.replaceChildren();
  const historyState = projectHistory.getState();
  [...entries].reverse().forEach((entry) => {
    const button = document.createElement('button');
    button.type = 'button';
    const isUndone = !entry.initial && entry.index >= historyState.cursor;
    button.className = `project-history-entry${entry.current ? ' is-current' : ''}${isUndone ? ' is-undone' : ''}`;
    button.dataset.historyEntry = entry.id;
    const labelParts = getProjectHistoryLabelParts(entry.label, entry.initial);
    button.dataset.historyAction = labelParts.operationKind;
    button.setAttribute('aria-current', entry.current ? 'step' : 'false');
    const label = document.createElement('span');
    label.className = 'project-history-entry-label';
    if (labelParts.operation) {
      const operation = document.createElement('span');
      operation.className = 'project-history-entry-operation';
      operation.dataset.historyOperation = labelParts.operationKind;
      operation.textContent = `${labelParts.operation}${labelParts.subject}`;
      label.append(operation);
    }
    const detail = document.createElement('span');
    detail.className = 'project-history-entry-detail';
    detail.textContent = labelParts.detail;
    label.append(detail);
    button.append(label);
    if (entry.current) {
      const current = document.createElement('span');
      current.className = 'project-history-entry-current';
      current.textContent = '当前状态';
      button.append(current);
    }
    if (entry.saved) {
      const saved = document.createElement('span');
      saved.className = 'project-history-entry-saved';
      saved.textContent = '已保存';
      button.append(saved);
    }
    elements.projectHistoryList.append(button);
  });
}

// [DIY新增-属性/历史页签切换] 只替换上半区域内容，图层堆栈始终留在原位。
function setInspectorTab(tab) {
  const historyActive = tab === 'history';
  elements.inspectorPropertiesTab.classList.toggle('is-active', !historyActive);
  elements.inspectorHistoryTab.classList.toggle('is-active', historyActive);
  elements.inspectorPropertiesTab.setAttribute('aria-selected', String(!historyActive));
  elements.inspectorHistoryTab.setAttribute('aria-selected', String(historyActive));
  elements.propertyEditorContent.hidden = historyActive;
  elements.projectHistoryContent.hidden = !historyActive;
  if (historyActive) renderProjectHistoryList();
}

// [DIY新增-工程历史交互绑定] 事件在应用既有处理器之后提交快照，确保读取到完整修改结果。
function attachProjectHistoryEvents() {
  elements.inspectorPropertiesTab.addEventListener('click', () => setInspectorTab('properties'));
  elements.inspectorHistoryTab.addEventListener('click', () => setInspectorTab('history'));
  let historyEventController = null;
  elements.projectHistoryList.addEventListener('click', (event) => {
    const entry = event.target.closest('[data-history-entry]');
    if (!entry) return;
    // [DIY修复-历史跳转不是编辑] 清除悬挂的输入/拖动快照，再只移动时间线游标。
    historyEventController?.discardPending();
    historyNavigationInProgress = true;
    try {
      if (projectHistory.jumpTo(entry.dataset.historyEntry)) renderProjectHistoryList();
    } finally {
      queueMicrotask(() => { historyNavigationInProgress = false; });
    }
  });

  // [DIY新增-撤回重做快捷键] 文本输入控件及任何原生 dialog 内均保留浏览器自身撤回行为。
  document.addEventListener('keydown', (event) => {
    const shortcut = resolveHistoryShortcut(event);
    if (!shortcut) return;
    // 动作窗口自己维护临时历史，不能让 Ctrl+Z 穿透到画布工程。
    if (buttonActionSession && elements.buttonActionEditorDialog.open) {
      // 输入框仍聚焦时，input 事件只更新草稿以避免重绘抢焦点；按快捷键前先把当前输入折入局部历史。
      if (document.activeElement?.matches('[data-button-action-value]')) pushButtonActionSessionHistory();
      const changed = shortcut === 'redo'
        ? restoreButtonActionSessionHistory(buttonActionSession.cursor + 1)
        : restoreButtonActionSessionHistory(buttonActionSession.cursor - 1);
      if (changed) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      return;
    }
    const changed = shortcut === 'redo' ? projectHistory.redo() : projectHistory.undo();
    if (changed) {
      event.preventDefault();
      renderProjectHistoryList();
    }
  }, true);

  // [DIY新增-方向键贴图微移] 需在通用历史监听器之前消费方向键；否则它会把本次
  // 精确移动额外记成“修改工程”。仅处理已选中的贴图，输入控件与其他节点保留原行为。
  document.addEventListener('keydown', (event) => {
    if (!nudgeSelectedImageWithArrowKey(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  // [DIY新增-工程历史事件控制器接入] 事件基线与连续操作合并由独立模块处理，app.js 只提供快照和动作描述。
  historyEventController = createProjectHistoryEventController({
    document,
    history: projectHistory,
    capture: captureProjectHistorySnapshot,
    describe: describeProjectHistoryAction,
    onChange: () => {
      pruneCustomAssetHistoryCache();
      markProjectDirty();
      renderProjectHistoryList();
    },
    isSuspended: () => historyRestoreInProgress || historyNavigationInProgress || Boolean(buttonActionSession),
  });
  historyEventController.bind();
  renderProjectHistoryList();
}

// [DIY导出-资源包] 本阶段只下载 JSON + 透明 PNG 的 ZIP，绝不创建 DLL 或改写工程数据。
async function exportRuntimeResourcePackage() {
  const trigger = elements.exportRuntimePackage;
  if (!trigger || trigger.disabled) return;
  trigger.disabled = true;
  const previousText = trigger.textContent;
  trigger.textContent = '正在导出…';
  try {
    const snapshot = captureProjectHistorySnapshot();
    // [DIY导出-关卡差异读取] 仅在本次导出中读取用户已选 βdiy 文件的字节，交给计划器
    // 与 Hook 内置 NormalDIY 比较。完整原文件绝不进入 ZIP、工程快照或历史记录。
    const legacyLevels = (snapshot.levels?.levels ?? []).filter((level) => !Array.isArray(level.diyPatches));
    const levelBytesById = new Map(await Promise.all(legacyLevels.map(async (level) => {
      const sourceFile = levelPanelController.getLevelSourceFile(level.id);
      if (!sourceFile) throw new Error(`关卡“${level.name}”未保留 βdiy 文件，请在关卡编辑中重新选择一次文件后再导出`);
      return [String(level.id), new Uint8Array(await sourceFile.arrayBuffer())];
    })));
    const plan = createRuntimeJsonExportPlan(snapshot, {
      levelDiyBytesById: levelBytesById,
      // 按钮旧工程可能只记录 IMAGE_* 名称；将其解析为稳定 DDImage 地址，禁止误导出为 PNG。
      resolveNativeAddress: (resourceId) => findDDImage(resourceId)?.address ?? null,
      // [DIY导出-原生资源组] 旧工程即使仅保存地址，也可从当前绑定的资源目录反查所属组。
      resolveNativeResourceGroup: (resourceId) => {
        const entry = findDDImage(resourceId);
        return entry ? boundResources?.manifest?.get(entry.name)?.resourceGroup ?? null : null;
      },
    });
    const rasterizer = createRuntimeTransparentRasterizer({
      resolveImage: async (image) => {
        if (typeof image === 'string') return customAssetLibrary.get(image)?.objectUrl ?? null;
        if (!image) return null;
        if (image.objectUrl) return image.objectUrl;
        if (image.source === 'custom') return customAssetLibrary.get(image.resourceId)?.objectUrl ?? null;
        if (image.source === 'shapes') return shapeAssetLibrary.get(image.resourceId)?.objectUrl ?? null;
        return null;
      },
    });
    const pngEntries = await Promise.all(plan.resources.map((task) => rasterizer.rasterize(task)));
    const manifest = plan.resources.map(({ id, fileName, kind, nodeId, state }) => ({ id, fileName, kind, nodeId, state: state ?? null }));
    const archive = await buildRuntimePackageZip([
      { name: 'intro.json', data: JSON.stringify(plan.runtimeJson, null, 2) },
      { name: 'resources/manifest.json', data: JSON.stringify(manifest, null, 2) },
      // 关卡只保存相对 NormalDIY 的差异，供后续 DLL 构建器直接注册 Feature.patches。
      { name: 'levels/manifest.json', data: JSON.stringify(plan.levels.map(({ id, name, fileName, patches }) => ({ id, name, fileName, patchCount: patches.length })), null, 2) },
      ...pngEntries.map((entry) => ({ name: entry.fileName, data: entry.blob })),
    ]);
    const url = URL.createObjectURL(archive);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${ensureProjectFileName(currentProjectName).replace(PROJECT_FILE_EXTENSION, '')}-资源包.zip`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch (error) {
    showProjectFileMessage(`导出资源包失败：${error?.message || '未知错误'}`);
  } finally {
    trigger.disabled = false;
    trigger.textContent = previousText;
  }
}

// [DIY工程文件] 保存快捷键不创建历史项，只为当前历史游标添加保存标记，并直接打开系统另存为窗口。
function attachProjectFileEvents() {
  // 顶部新建仍保留未保存工程确认；确认丢弃或保存旧工程后才打开新工程信息表单。
  elements.newProject.addEventListener('click', requestNewProject);
  elements.saveProject.addEventListener('click', () => { void saveCurrentProject(); });
  elements.exportRuntimePackage.addEventListener('click', () => dllExportMenuController.open());
  dllExportMenuController.attachEvents();
  projectHomeController.attachEvents();
  // [DIY工程信息入口] 顶部包名仅展示；只有明确的按钮才能打开主要信息编辑窗口，避免误触改名。
  elements.editProjectInfo.addEventListener('click', () => openProjectSettings('edit'));
  elements.closeProjectSettings.addEventListener('click', closeProjectSettings);
  elements.cancelProjectSettings.addEventListener('click', closeProjectSettings);
  elements.saveProjectSettings.addEventListener('click', saveProjectSettings);
  elements.projectSettingsPackageMiddle.addEventListener('input', () => setProjectSettingsMessage());
  elements.projectSettingsPackageSuffix.addEventListener('input', () => { setProjectSettingsMessage(); updateProjectSettingsPackageIdentifierWarning(); });
  elements.projectSettingsPackageIdLock.addEventListener('click', () => setProjectSettingsPackageIdentifierLocked(projectSettingsPackageIdentifierUnlocked));
  elements.chooseProjectSettingsIcon.addEventListener('click', () => { elements.projectSettingsIconInput.value = ''; elements.projectSettingsIconInput.click(); });
  elements.clearProjectSettingsIcon.addEventListener('click', () => { releaseProjectSettingsSourceIcon(); projectSettingsIconDataUrl = ''; drawProjectSettingsIcon(); void updateProjectSettingsIconHint(); });
  elements.projectSettingsIconInput.addEventListener('change', () => { void loadProjectSettingsIcon(elements.projectSettingsIconInput.files?.[0]); });
  elements.projectSettingsIconZoom.addEventListener('input', () => { projectSettingsIconCrop.zoom = Number(elements.projectSettingsIconZoom.value) || 1; renderProjectSettingsIconCrop(); });
  elements.projectSettingsIconOffsetX.addEventListener('input', () => { projectSettingsIconCrop.offsetX = Number(elements.projectSettingsIconOffsetX.value) || 0; renderProjectSettingsIconCrop(); });
  elements.projectSettingsIconOffsetY.addEventListener('input', () => { projectSettingsIconCrop.offsetY = Number(elements.projectSettingsIconOffsetY.value) || 0; renderProjectSettingsIconCrop(); });
  elements.closeProjectName.addEventListener('click', closeProjectNameDialog);
  elements.cancelProjectName.addEventListener('click', closeProjectNameDialog);
  elements.saveProjectName.addEventListener('click', saveProjectName);
  elements.projectNameInput.addEventListener('input', () => setProjectNameMessage());
  elements.projectNameInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    saveProjectName();
  });
  elements.projectNameDialog.addEventListener('close', () => {
    pendingProjectNameHistoryBefore = null;
    setProjectNameMessage();
  });
  // [DIY停用-工程字体读取旧时机] 旧版在工程按钮/文件选择事件中请求系统字体；现统一由每次页面打开时的字体门禁读取。
  /*
  elements.openProject.addEventListener('click', () => {
    projectFontResolver.beginProjectLoadFontRead();
    elements.projectFileInput.value = '';
    elements.projectFileInput.click();
  });
  */
  // [DIY工程文件-读取按钮只打开文件选择器] 系统字体已在网页启动门禁中读取；此处优先取得可复用文件句柄，不支持时仍使用普通选择器。
  elements.openProject.addEventListener('click', () => {
    void openProjectPicker();
  });
  // [DIY工程文件-选择后读取] 选择工程文件只进入工程解析流程，不再请求系统字体权限。
  elements.projectFileInput.addEventListener('change', () => {
    const file = elements.projectFileInput.files?.[0];
    pendingProjectFileHandle = null;
    if (file) void requestProjectLoad(file);
  });
  /* [DIY停用-工程文件选择取消时清理字体请求] 系统字体读取已移出工程文件选择流程，不再需要 resolver 会话清理。
  elements.projectFileInput.addEventListener('cancel', () => {
    projectFontResolver.cancelProjectLoadFontRead();
    projectLoadFontReadSessionActive = false;
  });
  */
  /* [DIY停用-工程读取字体事件接线] 旧版在读取工程 click/change/cancel 中管理字体读取会话；现已移至页面启动门禁。
  // [DIY工程文件-读取按钮只打开文件选择器] 点击本身不读取系统字体、不触发字体授权窗口。
  elements.openProject.addEventListener('click', () => {
    // [DIY工程字体-重复读取拦截] 字体检查尚未结束时忽略新的工程读取请求。
    if (projectLoadFontReadSessionActive) return;
    elements.projectFileInput.value = '';
    elements.projectFileInput.click();
  });
  // [DIY工程字体-选中文件后读取] 文件选择器返回有效工程文件后，requestProjectLoad 会先显示进度，再同步发起唯一一次系统字体读取。
  elements.projectFileInput.addEventListener('change', () => {
    const file = elements.projectFileInput.files?.[0];
    if (!file) {
      projectFontResolver.cancelProjectLoadFontRead();
      projectLoadFontReadSessionActive = false;
      return;
    }
    void requestProjectLoad(file, { refreshSystemFonts: true });
  });
  // [DIY工程字体-文件选择取消] 用户取消选择时清除可能残留的 resolver 状态；此时尚未请求系统字体。
  elements.projectFileInput.addEventListener('cancel', () => {
    projectFontResolver.cancelProjectLoadFontRead();
    projectLoadFontReadSessionActive = false;
  });
  */
  const cancelProjectFontLoad = () => {
    pendingProjectFontLoad = null;
    pendingProjectFontRequirement = null;
    if (elements.projectFontMissingDialog.open) elements.projectFontMissingDialog.close();
  };
  elements.closeProjectFontMissing.addEventListener('click', cancelProjectFontLoad);
  elements.cancelProjectFontMissing.addEventListener('click', cancelProjectFontLoad);
  elements.projectFontMissingList.addEventListener('click', (event) => {
    const row = event.target.closest('[data-project-font-index]');
    if (!row || !pendingProjectFontLoad) return;
    pendingProjectFontRequirement = pendingProjectFontLoad.missingFonts[Number(row.dataset.projectFontIndex)] ?? null;
    renderProjectFontMissingDialog();
  });
  elements.chooseProjectFontDirectory.addEventListener('click', () => {
    elements.customFontDirectoryInput.value = '';
    elements.customFontDirectoryInput.click();
  });
  elements.chooseProjectFontFile.addEventListener('click', () => {
    if (!pendingProjectFontRequirement) {
      elements.projectFontMissingHint.textContent = '请先点击上方缺失字体中的一项。';
      return;
    }
    elements.projectFontFileInput.value = '';
    elements.projectFontFileInput.click();
  });
  elements.projectFontFileInput.addEventListener('change', () => { void resolveProjectFontFromFile(elements.projectFontFileInput.files?.[0]); });
  elements.customFontDirectoryInput.addEventListener('change', () => {
    const files = elements.customFontDirectoryInput.files;
    if (pendingProjectFontLoad) void resolveProjectFontsFromDirectory(files);
    else void loadCustomFontDirectory(files);
  });
  elements.replaceProjectFonts.addEventListener('click', () => {
    const pending = pendingProjectFontLoad;
    if (!pending) return;
    const fallback = selectProjectSystemFallback();
    const mappings = new Map(pending.missingFonts.map((font) => [font.family, fallback]));
    elements.projectFontMissingDialog.close();
    pendingProjectFontLoad = null;
    pendingProjectFontRequirement = null;
    continueProjectLoadAfterFontCheck(pending.file, pending.document, mappings);
  });
  elements.cancelProjectLoad.addEventListener('click', () => {
    pendingProjectFile = null;
    pendingProjectNeedsNativeResources = false;
    elements.projectLoadConfirmDialog.close();
  });
  elements.confirmProjectLoad.addEventListener('click', () => { void applyPendingProjectLoad(); });
  elements.cancelProjectNew.addEventListener('click', () => elements.projectNewConfirmDialog.close());
  elements.discardProjectNew.addEventListener('click', () => {
    pendingNewProjectAfterSave = false;
    elements.projectNewConfirmDialog.close();
    openProjectSettings('new');
  });
  elements.saveProjectNew.addEventListener('click', () => {
    pendingNewProjectAfterSave = true;
    elements.projectNewConfirmDialog.close();
    void saveCurrentProject();
  });
  const closeMessage = () => elements.projectFileMessageDialog.close();
  elements.closeProjectFileMessage.addEventListener('click', closeMessage);
  elements.confirmProjectFileMessage.addEventListener('click', closeMessage);
  document.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || String(event.key).toLowerCase() !== 's') return;
    event.preventDefault();
    void saveCurrentProject();
  }, true);
}

function renderAssetSearchTitle() {
  elements.assetSectionTitle.replaceChildren();
  const path = document.createElement('span');
  path.className = 'resource-path';
  const name = document.createElement('strong');
  name.textContent = '搜索结果';
  const detail = document.createElement('small');
  detail.textContent = `“${assetSearchQuery}”`;
  path.append(name, document.createTextNode(' / '), detail);
  elements.assetSectionTitle.append(path);
}

function appendNativeResourceItem(container, resource) {
  const item = document.createElement('button');
  item.className = 'asset-item resource-image-item';
  item.type = 'button';
  item.draggable = false;
  item.dataset.resourceId = resource.id;
  const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
  item.innerHTML = `<span class="asset-thumb resource-thumb"></span><span><b>${resource.id.replace(/^IMAGE_/, '')}</b><small>${catalogEntry?.address ?? resource.id}</small></span><em>⋮⋮</em>`;
  container.append(item);
  void renderResourceThumbnail(resource, catalogEntry, item);
}

function appendCustomResourceItem(container, asset) {
  const item = document.createElement('div');
  item.className = 'button-resource-item custom-resource-item';
  item.draggable = false;
  item.dataset.resourceId = asset.id;
  item.tabIndex = 0;
  item.setAttribute('aria-label', `${asset.name}，自定义贴图资源`);
  const main = document.createElement('div');
  main.className = 'button-resource-main';
  const thumbnail = document.createElement('span');
  thumbnail.className = 'button-resource-default-thumb';
  thumbnail.innerHTML = `<img src="${asset.objectUrl}" alt="" />`;
  const description = document.createElement('span');
  description.className = 'button-resource-description';
  description.innerHTML = `<b>${asset.name}</b><small>自定义贴图</small>`;
  const actions = document.createElement('span');
  actions.className = 'button-resource-actions';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'is-delete';
  remove.dataset.deleteCustomAsset = asset.id;
  remove.textContent = '删除';
  actions.append(remove);
  main.append(thumbnail, description, actions);
  item.append(main);
  container.append(item);
}

function shapeKindLabel(kind) {
  return ({ rect: '矩形', 'rounded-rect': '圆角矩形', ellipse: '圆形 / 椭圆', triangle: '三角形' })[kind] ?? '形状';
}

function appendShapeResourceItem(container, asset) {
  const item = document.createElement('div');
  item.className = 'button-resource-item shape-resource-item';
  item.draggable = false;
  item.dataset.resourceId = asset.id;
  item.tabIndex = 0;
  item.setAttribute('aria-label', `${asset.name}，形状贴图资源`);
  const main = document.createElement('div');
  main.className = 'button-resource-main';
  const thumbnail = document.createElement('span');
  thumbnail.className = 'button-resource-default-thumb';
  thumbnail.innerHTML = `<img src="${asset.objectUrl}" alt="" />`;
  const description = document.createElement('span');
  description.className = 'button-resource-description';
  description.innerHTML = `<b>${asset.name}</b><small>形状贴图 · ${shapeKindLabel(asset.kind)}</small>`;
  const actions = document.createElement('span');
  actions.className = 'button-resource-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.dataset.editShapeAsset = asset.id;
  edit.textContent = '编辑';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'is-delete';
  remove.dataset.deleteShapeAsset = asset.id;
  remove.textContent = '删除';
  actions.append(edit, remove);
  main.append(thumbnail, description, actions);
  item.append(main);
  container.append(item);
}

function createButtonResourceItem(component) {
  const item = document.createElement('div');
  item.className = 'button-resource-item';
  item.dataset.buttonComponentId = component.id;
  item.tabIndex = 0;
  item.setAttribute('aria-label', `${component.name}，按钮控件资源`);

  const main = document.createElement('div');
  main.className = 'button-resource-main';
  const defaultThumb = document.createElement('span');
  defaultThumb.className = 'button-resource-default-thumb';
  const defaultImage = component.images?.default;
  const defaultText = component.texts?.default;
  if (defaultImage?.objectUrl) {
    const image = document.createElement('img');
    image.src = defaultImage.objectUrl;
    image.alt = '';
    defaultThumb.append(image);
  } else if (defaultText) {
    defaultThumb.classList.add('is-text');
    defaultThumb.textContent = 'T';
    defaultThumb.style.fontFamily = defaultText.style?.family || 'Microsoft YaHei';
    defaultThumb.style.fontWeight = defaultText.style?.weight || '700';
  }

  const description = document.createElement('span');
  description.className = 'button-resource-description';
  const title = document.createElement('b');
  title.textContent = component.name;
  const subtitle = document.createElement('small');
  subtitle.textContent = '按钮控件 · 四状态贴图';
  description.append(title, subtitle);
  const actions = document.createElement('span');
  actions.className = 'button-resource-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.dataset.editButtonComponent = component.id;
  edit.textContent = '编辑';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'is-delete';
  remove.dataset.deleteButtonComponent = component.id;
  remove.textContent = '删除';
  actions.append(edit, remove);
  main.append(defaultThumb, description, actions);
  item.append(main);
  return item;
}

function renderAssetSearchResults() {
  setResourceBindingVisibility(false);
  renderAssetSearchTitle();
  elements.assetList.replaceChildren();
  elements.assetList.classList.remove('icon-view');
  let count = 0;

  if (boundResources) {
    listImageResources(boundResources.manifest)
      .filter((resource) => {
        const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
        return matchesAssetSearch(resource.id, catalogEntry?.address, catalogEntry?.name);
      })
      .forEach((resource) => {
        appendNativeResourceItem(elements.assetList, resource);
        count += 1;
      });
  }

  customAssetLibrary.assets
    .filter((asset) => matchesAssetSearch(asset.name, asset.id, '自定义贴图'))
    .forEach((asset) => {
      appendCustomResourceItem(elements.assetList, asset);
      count += 1;
    });

  shapeAssetLibrary.list()
    .filter((asset) => matchesAssetSearch(asset.name, asset.id, '形状贴图', shapeKindLabel(asset.kind)))
    .forEach((asset) => {
      appendShapeResourceItem(elements.assetList, asset);
      count += 1;
    });

  buttonComponentLibrary.list()
    .filter((component) => matchesAssetSearch(component.name, '按钮控件'))
    .forEach((component) => {
      elements.assetList.append(createButtonResourceItem(component));
      count += 1;
    });

  if (!count) {
    const empty = document.createElement('div');
    empty.className = 'button-resource-empty';
    empty.textContent = '没有匹配的控件';
    elements.assetList.append(empty);
  }
}

function renderNativeImageFolder() {
  activeResourceFolder = 'native';
  setResourceBindingVisibility(false);
  if (!boundResources) {
    renderImageFolder();
    return;
  }

  renderAssetTitle('native');
  const resources = listImageResources(boundResources.manifest);
  elements.assetList.innerHTML = '';
  elements.assetList.classList.toggle('icon-view', resourceViewMode === 'icons');
  resources.forEach((resource) => appendNativeResourceItem(elements.assetList, resource));
}

async function renderResourceThumbnail(resource, catalogEntry, item) {
  const thumbnail = item.querySelector('.resource-thumb');
  const detail = item.querySelector('small');
  try {
    const preview = await loadPreviewForResource(resource, boundResources.binding);
    if (!preview) {
      detail.textContent = `${catalogEntry?.address ?? resource.id} · 未找到文件`;
      item.classList.add('is-missing');
      return;
    }

    sceneImageUrls.add(preview.objectUrl);
    const image = new Image();
    image.src = preview.objectUrl;
    image.alt = resource.id;
    thumbnail.replaceChildren(image);
    detail.textContent = `${catalogEntry?.address ?? resource.id} · ${preview.fileName}`;
  } catch {
    detail.textContent = `${catalogEntry?.address ?? resource.id} · 未找到文件`;
    item.classList.add('is-missing');
  }
}

function renderCustomImageFolder() {
  activeResourceFolder = 'custom';
  setResourceBindingVisibility(false);
  renderAssetTitle('custom');
  elements.assetList.classList.remove('is-external-drop-target');
  const isIconView = resourceViewMode === 'icons';
  elements.assetList.classList.toggle('icon-view', isIconView);
  elements.assetList.innerHTML = isIconView
    ? '<button class="import-custom-image is-icon-only" type="button" data-import-custom-image aria-label="导入自定义贴图" title="导入自定义贴图">＋</button>'
    : '<button class="import-custom-image" type="button" data-import-custom-image>＋ 导入自定义贴图</button>';

  customAssetLibrary.assets.forEach((asset) => appendCustomResourceItem(elements.assetList, asset));
}

function renderShapeImageFolder() {
  activeResourceFolder = 'shapes';
  setResourceBindingVisibility(false);
  renderAssetTitle('shapes');
  const isIconView = resourceViewMode === 'icons';
  elements.assetList.classList.remove('is-external-drop-target');
  elements.assetList.classList.toggle('icon-view', isIconView);
  elements.assetList.innerHTML = isIconView
    ? '<button class="import-custom-image is-icon-only" type="button" data-create-shape-asset aria-label="新增形状贴图" title="新增形状贴图">＋</button>'
    : '<button class="import-custom-image" type="button" data-create-shape-asset>＋ 新增形状贴图</button>';
  shapeAssetLibrary.list().forEach((asset) => appendShapeResourceItem(elements.assetList, asset));
}

function getShapeEditorDefinition() {
  return shapeAssetLibrary.normalizeDefinition({
    kind: elements.shapeAssetKind.value,
    width: elements.shapeAssetWidth.value,
    height: elements.shapeAssetHeight.value,
    fill: elements.shapeAssetFill.value,
    fillOpacity: Number(elements.shapeAssetOpacity.value) / 100,
    strokeEnabled: elements.shapeAssetStrokeEnabled.checked,
    stroke: elements.shapeAssetStroke.value,
    strokeWidth: elements.shapeAssetStrokeWidth.value,
    radius: elements.shapeAssetRadius.value,
  });
}

function syncShapeEditorPreview() {
  const definition = getShapeEditorDefinition();
  const preview = elements.shapeEditorPreview;
  const scale = Math.min(1, 280 / definition.width, 210 / definition.height);
  preview.style.width = `${Math.max(18, Math.round(definition.width * scale))}px`;
  preview.style.height = `${Math.max(18, Math.round(definition.height * scale))}px`;
  preview.style.backgroundColor = definition.fill;
  preview.style.opacity = String(definition.fillOpacity);
  preview.style.border = definition.strokeEnabled ? `${definition.strokeWidth}px solid ${definition.stroke}` : '0 solid transparent';
  preview.style.borderRadius = definition.kind === 'ellipse' ? '50%' : definition.kind === 'rounded-rect' ? `${definition.radius}px` : '0';
  preview.style.clipPath = definition.kind === 'triangle' ? 'polygon(50% 0, 100% 100%, 0 100%)' : 'none';
  elements.shapeAssetOpacityValue.textContent = `${Math.round(definition.fillOpacity * 100)}%`;
  elements.shapeAssetStrokeFields.hidden = !definition.strokeEnabled;
  elements.shapeAssetRadiusField.hidden = definition.kind !== 'rounded-rect';
}

function openShapeEditorDialog(assetId = null) {
  const asset = assetId ? shapeAssetLibrary.get(assetId) : null;
  editingShapeAssetId = asset?.id ?? null;
  const definition = asset?.definition ?? null;
  elements.shapeEditorTitle.textContent = asset ? '编辑形状贴图' : '新增形状贴图';
  elements.createShapeAsset.textContent = asset ? '保存形状贴图' : '新增形状贴图';
  elements.shapeAssetName.value = asset?.name ?? `形状贴图 ${shapeAssetLibrary.list().length + 1}`;
  elements.shapeAssetKind.value = definition?.kind ?? 'rect';
  elements.shapeAssetWidth.value = definition?.width ?? 120;
  elements.shapeAssetHeight.value = definition?.height ?? 80;
  elements.shapeAssetFill.value = definition?.fill ?? '#ffffff';
  elements.shapeAssetOpacity.value = Math.round((definition?.fillOpacity ?? 1) * 100);
  elements.shapeAssetStrokeEnabled.checked = definition?.strokeEnabled ?? false;
  elements.shapeAssetStroke.value = definition?.stroke ?? '#111827';
  elements.shapeAssetStrokeWidth.value = definition?.strokeWidth ?? 1;
  elements.shapeAssetRadius.value = definition?.radius ?? 12;
  syncShapeEditorPreview();
  if (!elements.shapeEditorDialog.open) elements.shapeEditorDialog.showModal();
}

function refreshShapeAssetConsumers(asset) {
  sceneManager.refreshImageResourcePreview(asset.id, asset.objectUrl);
  sceneManager.refreshButtonImageResourceReference(asset.id, {
    name: asset.name,
    objectUrl: asset.objectUrl,
  });
  buttonComponentLibrary.refreshResourceReference(asset.id, {
    name: asset.name,
    objectUrl: asset.objectUrl,
  });
  renderSceneNodes();
  selectNode(activeNodeId);
  if (elements.buttonResourcePickerDialog.open && activeButtonPickerTab === 'shapes') renderButtonResourcePicker();
}

function refreshShapeResourceViews() {
  if (activeResourceFolder === 'shapes') renderShapeImageFolder();
  else if (activeResourceFolder === 'images') renderImageFolder();
  else if (activeResourceFolder === 'root') renderResourceRoot();
  else if (activeResourceFolder === 'search') renderAssetSearchResults();
}

function createShapeAssetFromEditor() {
  if (hasReservedSearchCharacter(elements.shapeAssetName.value)) {
    showProjectFileMessage(reservedSearchCharacterMessage);
    return;
  }
  const historyBefore = captureProjectHistorySnapshot();
  const definition = getShapeEditorDefinition();
  const previous = editingShapeAssetId ? shapeAssetLibrary.get(editingShapeAssetId) : null;
  const asset = previous
    ? shapeAssetLibrary.update(previous.id, { name: elements.shapeAssetName.value, ...definition })
    : shapeAssetLibrary.add({ name: elements.shapeAssetName.value, ...definition });
  if (!asset) return;
  if (previous) refreshShapeAssetConsumers(asset);
  editingShapeAssetId = null;
  elements.shapeEditorDialog.close();
  // 从按钮／子控件选择器进入时，不丢失原先的选择上下文；新增后直接把新形状列出来。
  if (elements.buttonResourcePickerDialog.open && activeButtonPickerTab === 'shapes') {
    renderButtonResourcePicker();
  }
  refreshShapeResourceViews();
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `${previous ? '调整' : '新增'}形状贴图 ${asset.name}` });
}

function requestDeleteShapeAsset(assetId) {
  const asset = shapeAssetLibrary.get(assetId);
  if (!asset) return;
  const buttonReferenceCount = buttonComponentLibrary.countResourceReferences(asset.id)
    + sceneManager.countButtonImageResourceReferences(asset.id);
  if (buttonReferenceCount) {
    showProjectFileMessage(`“${asset.name}”仍被 ${buttonReferenceCount} 处按钮贴图引用。请先在按钮控件中移除或替换该形状后再删除。`);
    return;
  }
  const sceneReferenceCount = sceneManager.getSnapshot().scenes
    .reduce((count, scene) => count + scene.nodes.filter((node) => node.type === '图片' && String(node.ddImage) === asset.id).length, 0);
  pendingShapeDeleteId = asset.id;
  pendingCustomAssetDeleteId = null;
  elements.shapeDeleteTitle.textContent = '删除形状贴图？';
  elements.shapeDeleteMessage.textContent = sceneReferenceCount
    ? `删除“${asset.name}”会同时删除画布中引用它的 ${sceneReferenceCount} 个贴图节点；可通过历史记录撤回。`
    : `删除“${asset.name}”后将无法继续编辑此形状贴图；可通过历史记录撤回。`;
  if (!elements.shapeDeleteDialog.open) elements.shapeDeleteDialog.showModal();
}

function confirmDeleteShapeAsset() {
  const asset = pendingShapeDeleteId ? shapeAssetLibrary.get(pendingShapeDeleteId) : null;
  pendingShapeDeleteId = null;
  elements.shapeDeleteDialog.close();
  if (!asset) return;
  const historyBefore = captureProjectHistorySnapshot();
  const removedNodeCount = sceneManager.removeImageNodesByResourceId(asset.id);
  const removed = shapeAssetLibrary.remove(asset.id);
  if (!removed) return;
  const activeScene = sceneManager.getActiveScene();
  if (activeScene) {
    sceneState = activeScene.sceneState;
    layerTreeState = activeScene.layerTreeState;
    activeNodeId = activeScene.activeNodeId;
  }
  clearAlignmentGuides();
  renderSceneNodes();
  selectNode(activeNodeId);
  if (elements.buttonResourcePickerDialog.open && activeButtonPickerTab === 'shapes') renderButtonResourcePicker();
  refreshShapeResourceViews();
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `删除形状贴图 ${removed.name}${removedNodeCount ? `（${removedNodeCount} 个画布节点）` : ''}` });
}

// [DIY自定义贴图删除] 自定义贴图的 URL 仅在本会话有效；删除前必须阻止按钮引用，
// 画布普通贴图引用则在确认后与资源一并清除，避免读取工程后留下空白节点。
function requestDeleteCustomAsset(assetId) {
  const asset = customAssetLibrary.get(assetId);
  if (!asset) return;
  const buttonReferenceCount = buttonComponentLibrary.countResourceReferences(asset.id)
    + sceneManager.countButtonImageResourceReferences(asset.id);
  if (buttonReferenceCount) {
    showProjectFileMessage(`“${asset.name}”仍被 ${buttonReferenceCount} 处按钮贴图引用。请先在按钮控件中移除或替换后再删除。`);
    return;
  }
  const sceneReferenceCount = sceneManager.getSnapshot().scenes
    .reduce((count, scene) => count + scene.nodes.filter((node) => node.type === '图片' && String(node.ddImage) === asset.id).length, 0);
  // 自定义图片的二进制数据不进入 Ctrl+Z 快照；若此处删除画布节点，撤回会恢复成失效引用。
  // 因此与按钮引用一致，要求先由用户移除画布引用，保证删除操作本身可逆边界清晰。
  if (sceneReferenceCount) {
    showProjectFileMessage(`“${asset.name}”仍被画布中的 ${sceneReferenceCount} 个贴图节点引用。请先替换或删除这些画布贴图后再删除资源。`);
    return;
  }
  pendingShapeDeleteId = null;
  pendingCustomAssetDeleteId = asset.id;
  elements.shapeDeleteTitle.textContent = '删除自定义贴图？';
  elements.shapeDeleteMessage.textContent = `删除“${asset.name}”后需要重新导入才可再次使用。`;
  if (!elements.shapeDeleteDialog.open) elements.shapeDeleteDialog.showModal();
}

function confirmPendingAssetDelete() {
  if (pendingCustomAssetDeleteId) {
    const asset = customAssetLibrary.get(pendingCustomAssetDeleteId);
    pendingCustomAssetDeleteId = null;
    elements.shapeDeleteDialog.close();
    if (!asset) return;
    const historyBefore = captureProjectHistorySnapshot();
    const removed = customAssetLibrary.remove(asset.id);
    if (!removed) return;
    if (elements.buttonResourcePickerDialog.open && activeButtonPickerTab === 'custom') renderButtonResourcePicker();
    if (activeResourceFolder === 'custom') renderCustomImageFolder();
    else if (activeResourceFolder === 'images') renderImageFolder();
    else if (activeResourceFolder === 'root') renderResourceRoot();
    // remove() 仅隐藏资源并保留会话缓存；历史恢复可原样复用同一个 File/Object URL。
    recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `删除贴图 ${removed.name}` });
    return;
  }
  confirmDeleteShapeAsset();
}

// [DIY停用-按钮编辑弹窗第一阶段] 保留旧版仅打开蓝色占位弹窗的实现，正式参数编辑器由下方函数接替。
// function openButtonEditorDialog() {
//   if (!elements.buttonEditorDialog.open) {
//     elements.buttonEditorDialog.showModal();
//   }
// }

/* [DIY停用-按钮编辑器13参数交互] 保留上一版 null 字段与参数弹窗逻辑，当前按钮控件制作器只管理四种状态贴图。
// [DIY新增-按钮编辑器参数布局] 根据 null 选项切换对应数值输入框；只影响弹窗 UI，不写入场景数据。
function syncButtonEditorNullableFields(toggle) {
  const fieldKey = toggle.dataset.nullToggle;
  const useNull = toggle.checked;
  elements.buttonEditorDialog.querySelectorAll(`[data-null-fields="${fieldKey}"]`).forEach((field) => {
    field.disabled = useNull;
  });
  const status = elements.buttonEditorDialog.querySelector(`[data-null-status="${fieldKey}"]`);
  if (status) {
    status.textContent = useNull ? status.dataset.nullLabel : '自定义';
    status.classList.toggle('is-inherited', useNull);
  }
}

// [DIY新增-按钮编辑器参数布局] 打开正式参数编辑器，并在打开时同步所有可空参数的初始状态。
function openButtonEditorDialog() {
  elements.buttonEditorDialog.querySelectorAll('[data-null-toggle]').forEach(syncButtonEditorNullableFields);
  if (!elements.buttonEditorDialog.open) {
    elements.buttonEditorDialog.showModal();
  }
}

function renderButtonFolder() {
  activeResourceFolder = 'button';
  setResourceBindingVisibility(false);
  renderAssetTitle('button');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="按钮">＋ 新增按钮</button>';
}

*/

// 新建、模板编辑与画布按钮编辑共用同一草稿；画布按钮只会写回自己的控件快照。
function openButtonEditorDialog(componentId = null, { nodeId = null } = {}) {
  const node = nodeId ? getNode(nodeId) : null;
  if (nodeId && node?.type !== '按钮') return;
  const component = node ? getButtonNodeComponent(node) : (componentId ? buttonComponentLibrary.get(componentId) : null);
  if ((componentId && !component) || (nodeId && !component)) return;
  if (activeButtonDraft) buttonComponentLibrary.discardDraft(activeButtonDraft);
  editingButtonComponentId = node ? null : (component?.id ?? null);
  editingButtonNodeId = node?.id ?? null;
  activeButtonDraft = buttonComponentLibrary.createDraft(component);
  buttonChildLayerManager.reset(activeButtonDraft);
  activeButtonChildImageId = null;
  activeButtonChildTextId = null;
  closeButtonChildManager();
  elements.buttonComponentName.value = component?.name ?? `按钮控件 ${buttonComponentLibrary.list().length + 1}`;
  elements.buttonEditorTitle.textContent = node ? '编辑画布按钮' : (component ? '编辑按钮控件' : '新建按钮控件');
  elements.createButtonComponent.textContent = node ? '保存画布按钮' : (component ? '保存修改' : '创建按钮控件');
  elements.buttonComponentMessage.textContent = '';
  elements.createButtonComponent.disabled = !activeButtonDraft.images.default && !activeButtonDraft.texts.default;
  elements.buttonPreviewDisabled.checked = false;
  buttonPreviewInteraction = 'default';
  buttonImageStates.forEach(renderButtonDraftState);
  renderButtonLivePreview();
  if (!elements.buttonEditorDialog.open) elements.buttonEditorDialog.showModal();
}

function openSelectedButtonEditor() {
  const node = activeNodeId ? getNode(activeNodeId) : null;
  if (!node || node.type !== '按钮') return;
  openButtonEditorDialog(null, { nodeId: node.id });
}

function createButtonNodeComponentSnapshot(node, draft, name) {
  const existing = getButtonNodeComponent(node) ?? {};
  const copyImage = (image) => image ? { ...image, ownsObjectUrl: false } : null;
  const copyText = (text) => text ? { ...text, style: { ...(text.style ?? {}) } } : null;
  return {
    ...existing,
    id: existing.id ?? node.componentId ?? `scene-button:${node.id}`,
    name: String(name || existing.name || '按钮控件').trim() || '按钮控件',
    type: '按钮控件',
    images: Object.fromEntries(buttonImageStates.map((state) => [state, copyImage(draft.images?.[state])])),
    texts: Object.fromEntries(buttonImageStates.map((state) => [state, copyText(draft.texts?.[state])])),
    children: (draft.children ?? []).map((child) => ({
      ...child,
      image: copyImage(child.image),
      style: child.style ? { ...child.style } : null,
    })),
    baseWidth: draft.baseWidth ?? null,
    baseHeight: draft.baseHeight ?? null,
    baseLayerIndex: Number.isInteger(draft.baseLayerIndex) ? draft.baseLayerIndex : 0,
    updatedAt: Date.now(),
  };
}

function openButtonChildManager() {
  if (!activeButtonDraft) return;
  // 打开管理器本身不等于选中任何子控件，也不能自动触发预览高亮。
  activeButtonChildImageId = null;
  activeButtonChildTextId = null;
  buttonPreviewMainNodeInteractive = false;
  buttonPreviewInteraction = 'default';
  buttonChildLayerManager.clearSelection();
  elements.buttonChildHighlight.checked = false;
  setButtonChildHighlightVisible(false);
  elements.buttonChildManager.hidden = false;
  renderButtonChildLayerManager();
  renderButtonLivePreview();
}

function closeButtonChildManager() {
  if (elements.buttonChildManager) elements.buttonChildManager.hidden = true;
  if (activeButtonDraft) renderButtonLivePreview();
}

function openButtonChildImageEditor(childId, { pickImage = false } = {}) {
  const child = buttonChildLayerManager.list().find((layer) => layer.id === childId && layer.type === '贴图');
  if (!child) return;
  activeButtonChildImageId = child.id;
  activeButtonChildTextId = null;
  buttonPreviewMainNodeInteractive = false;
  setButtonChildHighlightVisible(true);
  buttonChildLayerManager.select(child.id);
  closeButtonChildManager();
  elements.buttonChildImageEditor.hidden = false;
  renderButtonChildImageEditor();
  if (pickImage) openButtonChildImagePicker();
}

function closeButtonChildImageEditor() {
  elements.buttonChildHighlight.checked = false;
  activeButtonChildImageId = null;
  buttonPreviewMainNodeInteractive = false;
  setButtonChildHighlightVisible(false);
  elements.buttonChildImageEditor.hidden = true;
  renderButtonLivePreview();
  openButtonChildManager();
}

function syncButtonChildTextFontOptions(selectedFamily) {
  const options = [...elements.textFontFamily.options].map((option) => option.cloneNode(true));
  elements.buttonChildTextFontFamily.replaceChildren(...options);
  if (![...elements.buttonChildTextFontFamily.options].some((option) => option.value === selectedFamily)) {
    elements.buttonChildTextFontFamily.append(new Option(selectedFamily, selectedFamily));
  }
  elements.buttonChildTextFontFamily.value = selectedFamily;
}

function getActiveButtonChildText() {
  return buttonChildLayerManager.list().find((layer) => layer.id === activeButtonChildTextId && layer.type === '文字') ?? null;
}

// 子控件管理器才是画布当前选中项的唯一来源。编辑面板的 id 仅用于填充对应表单，
// 不能反过来覆盖当前画布的选中项，否则在图层列表切换后会拖动到旧控件。
function getSelectedButtonChildId() {
  const selected = buttonChildLayerManager.getSelected();
  if (selected && !selected.locked && selected.id !== 'button-base') return selected.id;
  return null;
}

function openButtonChildTextEditor(childId) {
  const child = buttonChildLayerManager.list().find((layer) => layer.id === childId && layer.type === '文字');
  if (!child) return;
  activeButtonChildImageId = null;
  activeButtonChildTextId = child.id;
  buttonPreviewMainNodeInteractive = false;
  setButtonChildHighlightVisible(true);
  buttonChildLayerManager.select(child.id);
  closeButtonChildManager();
  elements.buttonChildTextEditor.hidden = false;
  renderButtonChildTextEditor();
}

function closeButtonChildTextEditor() {
  elements.buttonChildHighlight.checked = false;
  activeButtonChildTextId = null;
  buttonPreviewMainNodeInteractive = false;
  setButtonChildHighlightVisible(false);
  elements.buttonChildTextEditor.hidden = true;
  renderButtonLivePreview();
  openButtonChildManager();
}

function getActiveButtonChildImage() {
  return buttonChildLayerManager.list().find((layer) => layer.id === activeButtonChildImageId && layer.type === '贴图') ?? null;
}

function renderButtonChildTextEditor() {
  const child = getActiveButtonChildText();
  if (!child) return;
  const style = child.style ?? {};
  elements.buttonChildTextTitle.textContent = `编辑${child.name}`;
  elements.buttonChildTextName.value = child.name;
  elements.buttonChildTextContent.value = child.text ?? '';
  syncButtonChildTextFontOptions(style.family ?? 'Microsoft YaHei');
  elements.buttonChildTextFontSize.value = String(style.size ?? 36);
  elements.buttonChildTextFontWeight.value = String(style.weight ?? '700');
  elements.buttonChildTextItalic.checked = Boolean(style.italic);
  elements.buttonChildTextAlign.value = style.align ?? 'center';
  elements.buttonChildTextVerticalAlign.value = style.verticalAlign ?? 'center';
  elements.buttonChildTextColor.value = style.color ?? '#ffffff';
  elements.buttonChildTextStrokeEnabled.checked = Boolean(style.strokeEnabled);
  elements.buttonChildTextStrokeColor.value = style.strokeColor ?? '#111827';
  elements.buttonChildTextStrokeWidth.value = String(style.strokeWidth ?? 2);
  elements.buttonChildTextStrokeFields.hidden = !style.strokeEnabled;
  elements.buttonChildTextShadowEnabled.checked = Boolean(style.shadowEnabled);
  elements.buttonChildTextShadowColor.value = style.shadowColor ?? '#000000';
  elements.buttonChildTextShadowX.value = String(style.shadowX ?? 2);
  elements.buttonChildTextShadowY.value = String(style.shadowY ?? 2);
  elements.buttonChildTextShadowBlur.value = String(style.shadowBlur ?? 0);
  elements.buttonChildTextShadowFields.hidden = !style.shadowEnabled;
  elements.buttonChildTextDisabledOnly.checked = Boolean(child.disabledOnly);
  elements.buttonChildTextX.value = String(child.x ?? 0);
  elements.buttonChildTextY.value = String(child.y ?? 0);
  elements.buttonChildTextWidth.value = String(child.width ?? 180);
  elements.buttonChildTextHeight.value = String(child.height ?? 64);
  renderButtonLivePreview();
}

function updateButtonChildTextDefinition() {
  const child = getActiveButtonChildText();
  if (!child) return;
  const updated = buttonChildLayerManager.setTextDefinition(child.id, {
    name: elements.buttonChildTextName.value,
    text: elements.buttonChildTextContent.value,
    style: {
      family: elements.buttonChildTextFontFamily.value,
      fontResourceId: elements.buttonChildTextFontFamily.selectedOptions[0]?.dataset.fontResourceId ?? null,
      size: Math.max(1, Number(elements.buttonChildTextFontSize.value) || 36),
      weight: elements.buttonChildTextFontWeight.value,
      italic: elements.buttonChildTextItalic.checked,
      align: elements.buttonChildTextAlign.value,
      verticalAlign: elements.buttonChildTextVerticalAlign.value,
      color: elements.buttonChildTextColor.value,
      strokeEnabled: elements.buttonChildTextStrokeEnabled.checked,
      strokeColor: elements.buttonChildTextStrokeColor.value,
      strokeWidth: Math.max(0, Number(elements.buttonChildTextStrokeWidth.value) || 0),
      shadowEnabled: elements.buttonChildTextShadowEnabled.checked,
      shadowColor: elements.buttonChildTextShadowColor.value,
      shadowX: Number(elements.buttonChildTextShadowX.value) || 0,
      shadowY: Number(elements.buttonChildTextShadowY.value) || 0,
      shadowBlur: Math.max(0, Number(elements.buttonChildTextShadowBlur.value) || 0),
    },
  });
  // 文字样式或内容变大时，显示矩形至少扩展到能完整容纳文字的尺寸；
  // 已由用户拖小的矩形不会在普通编辑时被回填缩小。
  if (updated) {
    const minimum = measureButtonChildTextRect(updated);
    if ((updated.width ?? 0) < minimum.width || (updated.height ?? 0) < minimum.height) {
      buttonChildLayerManager.setGeometry(updated.id, {
        width: Math.max(updated.width ?? 0, minimum.width),
        height: Math.max(updated.height ?? 0, minimum.height),
      });
      const next = getActiveButtonChildText();
      if (next) {
        elements.buttonChildTextWidth.value = String(next.width);
        elements.buttonChildTextHeight.value = String(next.height);
      }
    }
  }
  renderButtonLivePreview();
}

function setButtonChildHighlightVisible(visible) {
  elements.buttonChildHighlight.closest('.button-preview-highlight').hidden = !visible;
}

function renderButtonChildImageEditor() {
  const child = getActiveButtonChildImage();
  if (!child) return;
  elements.buttonChildImageTitle.textContent = `编辑${child.name}`;
  elements.buttonChildImagePreview.replaceChildren();
  if (child.image?.objectUrl) {
    const image = document.createElement('img');
    image.src = child.image.objectUrl;
    image.alt = child.image.name;
    elements.buttonChildImagePreview.append(image);
    elements.buttonChildImageFileName.textContent = child.image.name;
    elements.buttonChildImageFileName.title = child.image.name;
  } else {
    elements.buttonChildImagePreview.append(Object.assign(document.createElement('span'), { className: 'button-state-placeholder', textContent: '▧' }));
    elements.buttonChildImageFileName.textContent = '尚未选择贴图';
    elements.buttonChildImageFileName.title = '';
  }
  elements.clearButtonChildImage.disabled = !child.image;
  elements.buttonChildDisabledOnly.checked = Boolean(child.disabledOnly);
  elements.buttonChildX.value = String(child.x ?? 0);
  elements.buttonChildY.value = String(child.y ?? 0);
  elements.buttonChildScaleX.value = String(child.scaleX ?? 1);
  elements.buttonChildScaleY.value = String(child.scaleY ?? 1);
  renderButtonLivePreview();
}

function openButtonChildImagePicker() {
  if (!getActiveButtonChildImage()) return;
  activeButtonPickerState = null;
  activeButtonPickerTab = boundResources ? 'native' : 'custom';
  document.querySelector('#buttonResourcePickerTitle').textContent = '选择贴图子控件贴图';
  elements.buttonResourcePickerState.textContent = '为贴图子控件选择资源区贴图';
  elements.buttonResourcePickerSearch.value = '';
  renderButtonResourcePicker();
  if (!elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.showModal();
}

function renderButtonChildLayerManager() {
  if (!elements.buttonChildLayers) return;
  const selected = buttonChildLayerManager.getSelected();
  const fragment = document.createDocumentFragment();
  // 列表从最上层到最底层显示，按钮节点恒为最底层且不可删除。
  buttonChildLayerManager.list().slice().reverse().forEach((layer) => {
    const row = document.createElement('div');
    row.className = `button-child-layer-row${layer.id === selected?.id ? ' is-selected' : ''}${layer.locked ? ' is-locked' : ''}`;
    row.dataset.buttonChildLayerId = layer.id;
    // 主节点只锁定删除，仍可和子控件一起调整前后图层。
    row.draggable = true;
    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'button-child-layer-select';
    select.dataset.buttonChildLayerId = layer.id;
    select.setAttribute('role', 'option');
    select.setAttribute('aria-selected', String(layer.id === selected?.id));
    const icon = document.createElement('span');
    icon.className = 'button-child-layer-icon';
    icon.setAttribute('aria-hidden', 'true');
    const thumbnail = layer.locked ? activeButtonDraft?.images.default : layer.image;
    if (thumbnail?.objectUrl) {
      const image = document.createElement('img');
      image.src = thumbnail.objectUrl;
      image.alt = '';
      icon.append(image);
    } else if (layer.locked && activeButtonDraft?.texts?.default) {
      icon.textContent = 'T';
      icon.style.fontFamily = activeButtonDraft.texts.default.style?.family || 'Microsoft YaHei';
      icon.style.fontWeight = activeButtonDraft.texts.default.style?.weight || '700';
    } else {
      icon.textContent = layer.type === '文字' ? 'T' : layer.type === '贴图' ? '▧' : '▣';
    }
    const summary = document.createElement('span');
    const name = document.createElement('b');
    name.textContent = layer.name;
    const type = document.createElement('small');
    type.textContent = layer.locked ? '' : layer.type;
    summary.append(name, type);
    select.append(icon, summary);
    if (layer.locked) {
      const lock = document.createElement('span');
      lock.className = 'button-child-layer-lock';
      lock.title = '主节点不可删除';
      lock.textContent = '🔒';
      select.append(lock);
    }
    row.append(select);
    if (!layer.locked) {
      const actions = document.createElement('span');
      actions.className = 'button-child-layer-actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.dataset.editButtonChild = layer.id;
      edit.textContent = '编辑';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'is-delete';
      remove.dataset.deleteButtonChild = layer.id;
      remove.textContent = '删除';
      actions.append(edit, remove);
      row.append(actions);
    }
    fragment.append(row);
  });
  elements.buttonChildLayers.replaceChildren(fragment);
}

function changeButtonChildLayerOrder(direction) {
  if (!buttonChildLayerManager.moveSelected(direction)) return false;
  renderButtonChildLayerManager();
  renderButtonLivePreview();
  return true;
}

function deleteSelectedButtonChild() {
  const removedId = buttonChildLayerManager.getSelected()?.id ?? null;
  if (!buttonChildLayerManager.removeSelected()) return false;
  if (activeButtonChildImageId === removedId) activeButtonChildImageId = null;
  if (activeButtonChildTextId === removedId) activeButtonChildTextId = null;
  elements.buttonChildHighlight.checked = false;
  setButtonChildHighlightVisible(false);
  renderButtonChildLayerManager();
  renderButtonLivePreview();
  return true;
}

function updateButtonChildGeometryFromInputs(changedField = null) {
  const child = getActiveButtonChildImage();
  if (!child) return;
  updateButtonChildGeometry(child, {
    x: elements.buttonChildX,
    y: elements.buttonChildY,
    scaleX: elements.buttonChildScaleX,
    scaleY: elements.buttonChildScaleY,
    lockAspect: elements.buttonChildLockAspect,
  }, changedField);
}

function updateButtonChildTextGeometryFromInputs(changedField = null) {
  const child = getActiveButtonChildText();
  if (!child) return;
  const updated = buttonChildLayerManager.setGeometry(child.id, {
    x: elements.buttonChildTextX.value,
    y: elements.buttonChildTextY.value,
    width: elements.buttonChildTextWidth.value,
    height: elements.buttonChildTextHeight.value,
  });
  if (!updated) return;
  const fitted = fitButtonChildTextToRect(updated);
  if (fitted) buttonChildLayerManager.setTextDefinition(updated.id, { style: fitted.style });
  const next = getActiveButtonChildText();
  if (next) {
    elements.buttonChildTextWidth.value = String(next.width);
    elements.buttonChildTextHeight.value = String(next.height);
    elements.buttonChildTextFontSize.value = String(next.style?.size ?? 36);
  }
  renderButtonLivePreview();
}

function measureButtonChildTextRect(child, forcedSize = null) {
  const style = child.style ?? {};
  const size = Math.max(1, Number(forcedSize ?? style.size) || 36);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  context.font = `${style.italic ? 'italic ' : ''}${style.weight ?? '700'} ${size}px "${style.family ?? 'Microsoft YaHei'}"`;
  const lines = String(child.text || '示例文字').split(/\r?\n/);
  const widest = Math.max(...lines.map((line) => context.measureText(line).width));
  const outline = style.strokeEnabled ? Math.max(0, Number(style.strokeWidth) || 0) * 2 : 0;
  return {
    width: Math.max(20, Math.ceil(widest + outline + 12)),
    height: Math.max(20, Math.ceil(lines.length * size * 1.18 + outline + 12)),
  };
}

function fitButtonChildTextToRect(child) {
  const width = Math.max(20, Number(child.width) || 20);
  const height = Math.max(20, Number(child.height) || 20);
  let size = Math.max(1, Number(child.style?.size) || 36);
  while (size > 1) {
    const required = measureButtonChildTextRect(child, size);
    if (required.width <= width && required.height <= height) break;
    size -= 1;
  }
  return size === (Number(child.style?.size) || 36) ? null : { style: { ...(child.style ?? {}), size } };
}

function updateButtonChildGeometry(child, fields, changedField = null) {
  let scaleX = Number(fields.scaleX.value);
  let scaleY = Number(fields.scaleY.value);
  if (!Number.isFinite(scaleX) || scaleX <= 0) scaleX = child.scaleX ?? 1;
  if (!Number.isFinite(scaleY) || scaleY <= 0) scaleY = child.scaleY ?? 1;
  // 默认锁定比例；用户取消勾选后才允许横纵方向独立缩放。
  if (fields.lockAspect.checked) {
    if (changedField === 'scaleX') {
      const ratio = (child.scaleY ?? 1) / Math.max(.01, child.scaleX ?? 1);
      scaleY = Math.round(scaleX * ratio * 100) / 100;
      fields.scaleY.value = String(scaleY);
    } else if (changedField === 'scaleY') {
      const ratio = (child.scaleX ?? 1) / Math.max(.01, child.scaleY ?? 1);
      scaleX = Math.round(scaleY * ratio * 100) / 100;
      fields.scaleX.value = String(scaleX);
    }
  }
  const updated = buttonChildLayerManager.setGeometry(child.id, {
    x: fields.x.value,
    y: fields.y.value,
    scaleX,
    scaleY,
  });
  if (!updated) return;
  // 输入值必须回读管理器归一化后的 Scale，避免属性框与实际变换精度不一致。
  if (child.type === '贴图') {
    fields.x.value = String(updated.x);
    fields.y.value = String(updated.y);
    fields.scaleX.value = String(updated.scaleX);
    fields.scaleY.value = String(updated.scaleY);
  }
  renderButtonLivePreview();
}

function beginButtonChildCanvasDrag(event) {
  // 图层可能被主节点或其他子控件遮住。只要列表中已选中一个贴图，
  // 在预览画布任意位置拖拽都应移动该贴图，不能依赖鼠标先点到它本身。
  const childId = getSelectedButtonChildId();
  const editingChildren = !elements.buttonChildManager.hidden || !elements.buttonChildImageEditor.hidden || !elements.buttonChildTextEditor.hidden;
  if (!editingChildren || event.button !== 0 || !childId || buttonPreviewMainNodeInteractive) return;
  const previewNode = [...elements.buttonLiveControl.querySelectorAll('[data-button-child-id]')]
    .find((entry) => entry.dataset.buttonChildId === childId);
  if (!previewNode) return;
  const child = buttonChildLayerManager.list().find((layer) => layer.id === childId && !layer.locked);
  if (!child) return;
  const resizeHandle = event.target.closest('[data-button-child-text-resize-handle], [data-button-child-image-resize-handle]');
  // 旧限制：child.type === '文字' || child.image?.source === 'shapes'；现在所有图片都使用 Scale 控制柄。
  const canResize = Boolean(resizeHandle) && (child.type === '文字' || child.type === '贴图');
  const image = child.type === '贴图' ? previewNode.firstElementChild : null;
  // 不能用尚未加载图片的零尺寸或占位尺寸计算缩放。
  if (canResize && image && !(image.naturalWidth > 0 && image.naturalHeight > 0)) return;
  buttonChildCanvasDrag = {
    childId: child.id,
    previewNode,
    pointerId: event.pointerId,
    startClientX: event.clientX,
    startClientY: event.clientY,
    startX: Number(child.x ?? 0),
    startY: Number(child.y ?? 0),
    mode: canResize ? 'resize' : 'move',
    handle: resizeHandle?.dataset.buttonChildTextResizeHandle ?? resizeHandle?.dataset.buttonChildImageResizeHandle ?? null,
    childType: child.type,
    startWidth: Number(child.width ?? previewNode.offsetWidth ?? 180),
    startHeight: Number(child.height ?? previewNode.offsetHeight ?? 64),
    // 每次拖动都基于按下时的快照计算，避免累计误差和重绘后节点替换的影响。
    imageTransform: image ? {
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      scaleX: Number(child.scaleX ?? 1),
      scaleY: Number(child.scaleY ?? 1),
      lockAspect: elements.buttonChildLockAspect.checked,
    } : null,
  };
  elements.buttonLiveControl.setPointerCapture?.(event.pointerId);
  previewNode.classList.add('is-moving');
  event.preventDefault();
  event.stopPropagation();
}

function moveButtonChildCanvasDrag(event) {
  const dragging = buttonChildCanvasDrag;
  if (!dragging || event.pointerId !== dragging.pointerId) return;
  const rect = elements.buttonLiveControl.getBoundingClientRect();
  const scaleX = rect.width / elements.buttonLiveControl.offsetWidth;
  const scaleY = rect.height / elements.buttonLiveControl.offsetHeight;
  const deltaX = Math.round((event.clientX - dragging.startClientX) / (scaleX > 0 ? scaleX : 1));
  const deltaY = Math.round((event.clientY - dragging.startClientY) / (scaleY > 0 ? scaleY : 1));
  let x = Math.round(dragging.startX + deltaX);
  let y = Math.round(dragging.startY + deltaY);
  let width = dragging.startWidth;
  let height = dragging.startHeight;
  if (dragging.mode === 'resize' && dragging.childType === '贴图') {
    // 鼠标屏幕位移只反算预览节点的 CSS 比例一次，不再除以子图层当前 Scale。
    const imageScale = resizeButtonChildImageScale(dragging.imageTransform, dragging.handle,
      (event.clientX - dragging.startClientX) / (scaleX > 0 ? scaleX : 1),
      (event.clientY - dragging.startClientY) / (scaleY > 0 ? scaleY : 1));
    x = dragging.startX;
    y = dragging.startY;
    buttonChildLayerManager.setGeometry(dragging.childId, imageScale);
    renderButtonLivePreview();
  } else if (dragging.mode === 'resize') {
    // 原文字矩形调整与排版分支保持不变；图片不再进入此分支。
    // 停用的图片旧路径：width = startWidth +/- deltaX / child.scaleX，
    // height = startHeight +/- deltaY / child.scaleY；setGeometry({ x, y, width, height })。
    const handle = dragging.handle;
    // 形状贴图调整的是固定左上角下的宽高，绝不能像文字矩形一样拖动原点。
    const isShape = dragging.childType === '贴图';
    const child = buttonChildLayerManager.list().find((layer) => layer.id === dragging.childId);
    const resizeX = deltaX / (Number(child?.scaleX) || 1);
    const resizeY = deltaY / (Number(child?.scaleY) || 1);
    if (handle.includes('w')) { if (!isShape) x = dragging.startX + deltaX; width = dragging.startWidth - resizeX; }
    if (handle.includes('e')) width = dragging.startWidth + resizeX;
    if (handle.includes('n')) { if (!isShape) y = dragging.startY + deltaY; height = dragging.startHeight - resizeY; }
    if (handle.includes('s')) height = dragging.startHeight + resizeY;
    const minimum = dragging.childType === '文字' ? 20 : 1;
    width = Math.max(minimum, width);
    height = Math.max(minimum, height);
    if (!isShape && handle.includes('w')) x = dragging.startX + (dragging.startWidth - width) * (Number(child?.scaleX) || 1);
    if (!isShape && handle.includes('n')) y = dragging.startY + (dragging.startHeight - height) * (Number(child?.scaleY) || 1);
    const updated = buttonChildLayerManager.setGeometry(dragging.childId, { x, y, width, height });
    const fitted = updated?.type === '文字' && fitButtonChildTextToRect(updated);
    if (fitted) buttonChildLayerManager.setTextDefinition(dragging.childId, fitted);
    renderButtonLivePreview();
  } else {
    buttonChildLayerManager.setGeometry(dragging.childId, { x, y });
    renderButtonLivePreview();
  }
  if (dragging.childId === activeButtonChildImageId) {
    elements.buttonChildX.value = String(x);
    elements.buttonChildY.value = String(y);
    // 控制柄和输入框共用管理器保存后的 Scale 数据。
    const next = buttonChildLayerManager.list().find((layer) => layer.id === dragging.childId);
    if (next) {
      elements.buttonChildScaleX.value = String(next.scaleX);
      elements.buttonChildScaleY.value = String(next.scaleY);
    }
  }
  if (dragging.childId === activeButtonChildTextId) {
    elements.buttonChildTextX.value = String(x);
    elements.buttonChildTextY.value = String(y);
    if (dragging.mode === 'resize') {
      const next = getActiveButtonChildText();
      elements.buttonChildTextWidth.value = String(next?.width ?? width);
      elements.buttonChildTextHeight.value = String(next?.height ?? height);
      elements.buttonChildTextFontSize.value = String(next?.style?.size ?? 36);
    }
  }
  event.preventDefault();
}

function finishButtonChildCanvasDrag(event) {
  const dragging = buttonChildCanvasDrag;
  if (!dragging || (event.pointerId !== undefined && event.pointerId !== dragging.pointerId)) return;
  elements.buttonLiveControl.releasePointerCapture?.(dragging.pointerId);
  buttonChildCanvasDrag = null;
  renderButtonLivePreview();
}

// [DIY新增-按钮控件制作器] 按预览区域的可用空间等比缩放：大图缩小、小图放大，始终完整可见。
function fitButtonPreviewImage(imageElement, preview) {
  const availableWidth = Math.max(1, preview.clientWidth - 16);
  const availableHeight = Math.max(1, preview.clientHeight - 16);
  const naturalWidth = imageElement.naturalWidth;
  const naturalHeight = imageElement.naturalHeight;
  if (!naturalWidth || !naturalHeight) return;

  const scale = Math.min(availableWidth / naturalWidth, availableHeight / naturalHeight);
  imageElement.style.width = `${Math.max(1, Math.round(naturalWidth * scale))}px`;
  imageElement.style.height = `${Math.max(1, Math.round(naturalHeight * scale))}px`;
}

// [DIY新增-按钮控件制作器] 把所选图片显示在对应状态卡片中，并保留可识别的文件名。
function renderButtonDraftImage(state, image) {
  if (!image) return;
  renderButtonDraftState(state);
}

function renderButtonDraftState(state) {
  const preview = elements.buttonEditorDialog.querySelector(`[data-button-preview="${state}"]`);
  const fileName = elements.buttonEditorDialog.querySelector(`[data-button-file-name="${state}"]`);
  const image = activeButtonDraft?.images?.[state] ?? null;
  const text = activeButtonDraft?.texts?.[state] ?? null;
  if (!preview || !fileName) return;

  preview.replaceChildren();
  if (image) {
    const imageElement = document.createElement('img');
    imageElement.src = image.objectUrl;
    imageElement.alt = `${state} 状态贴图预览`;
    imageElement.addEventListener('load', () => fitButtonPreviewImage(imageElement, preview), { once: true });
    preview.append(imageElement);
  }
  if (text) {
    const textElement = document.createElement('span');
    textElement.className = 'button-state-text-preview';
    textElement.textContent = text.text || '示例文字';
    textElement.style.fontFamily = text.style?.family || 'Microsoft YaHei';
    textElement.style.fontWeight = text.style?.weight || '700';
    textElement.style.fontStyle = text.style?.italic ? 'italic' : 'normal';
    textElement.style.color = text.style?.color || '#ffffff';
    textElement.style.textShadow = getFontTextEffects(text.style ?? {});
    preview.append(textElement);
  }
  if (!image && !text) preview.append(Object.assign(document.createElement('span'), { className: 'button-state-placeholder', textContent: '▧' }));

  const entries = [image?.name, text ? `文字：${text.name}` : null].filter(Boolean);
  fileName.textContent = entries.length ? entries.join(' + ') : (state === 'default' ? '尚未选择贴图或文字' : '未设置，沿用默认');
  fileName.title = fileName.textContent;
  elements.buttonEditorDialog.querySelector(`[data-button-state-card="${state}"]`)?.classList.toggle('has-image', Boolean(image || text));
  const clearButton = elements.buttonEditorDialog.querySelector(`[data-clear-button-image="${state}"]`);
  if (clearButton) clearButton.disabled = !image && !text;
  const textButton = elements.buttonEditorDialog.querySelector(`[data-pick-button-text="${state}"]`);
  if (textButton) textButton.textContent = text ? '编辑文字' : '新建文字';
  renderButtonLivePreview();
}

function resetButtonDraftImage(state) {
  renderButtonDraftState(state);
}

function clearButtonDraftImage(state) {
  if (!activeButtonDraft) return;
  const clearedImage = buttonComponentLibrary.clearDraftImage(activeButtonDraft, state);
  const clearedText = buttonComponentLibrary.clearDraftText(activeButtonDraft, state);
  if (!clearedImage && !clearedText) return;
  resetButtonDraftImage(state);
  elements.createButtonComponent.disabled = !activeButtonDraft.images.default && !activeButtonDraft.texts.default;
  elements.buttonComponentMessage.textContent = state === 'default' ? '默认状态内容已清空。' : '';
  renderButtonLivePreview();
}

// 编辑器内的试验画布只切换预览状态，不会修改按钮控件或场景节点。
function renderButtonLivePreview() {
  if (!elements.buttonLiveControl || !activeButtonDraft) return;
  const state = elements.buttonPreviewDisabled.checked ? 'disabled' : buttonPreviewInteraction;
  const image = activeButtonDraft.images[state] ?? activeButtonDraft.images.default;
  const text = activeButtonDraft.texts[state] ?? activeButtonDraft.texts.default;
  const highlightedChildId = !elements.buttonChildHighlight.checked ? null : getSelectedButtonChildId();
  const layerRenderOrder = getButtonLayerRenderOrder(buttonChildLayerManager.list());
  const baseLayerOrder = layerRenderOrder.find(({ layer }) => layer.id === 'button-base')?.zIndex ?? 1;
  // 编辑子控件时仍允许在“禁用状态”预览里拖动它；状态切换逻辑继续由复选框锁定。
  // 管理子控件时不能禁用原生 button，否则子贴图也会失去 pointer 事件，无法拖动。
  const editingChildren = !elements.buttonChildManager.hidden || !elements.buttonChildImageEditor.hidden || !elements.buttonChildTextEditor.hidden;
  elements.buttonLiveControl.setAttribute('aria-disabled', String(elements.buttonPreviewDisabled.checked && !editingChildren));
  elements.buttonLiveControl.classList.toggle('is-dimmed', Boolean(highlightedChildId));
  // 没有状态贴图时，按钮的尺寸不能退回到 54×34 的占位最小值；
  // 否则直接配置的状态文字会被窄框自动拆成多行，和右侧状态卡预览不一致。
  const textOnlyState = Boolean(text && !image);
  elements.buttonLiveControl.classList.toggle('is-text-only-state', textOnlyState);
  /* 停用：只按当前文字/主贴图决定 CSS 范围，会让主图被压缩、子图不缩放。
  if (textOnlyState) {
    const textBounds = measureButtonStateTextForPreview(text);
    elements.buttonLiveControl.style.width = `${textBounds.width}px`;
    elements.buttonLiveControl.style.height = `${textBounds.height}px`;
  } else {
    elements.buttonLiveControl.style.removeProperty('width');
    elements.buttonLiveControl.style.removeProperty('height');
  }
  */
  // 预览只缩放整个逻辑按钮，不能单独将主贴图压进 CSS 最大宽高。
  const previewDraft = activeButtonDraft;
  const previewImages = previewDraft.images.default;
  const previewTexts = previewDraft.texts.default;
  resolveButtonDesignSize(previewDraft, readImageDimensions, measureButtonStateTextForPreview).then((size) => {
    if (!size || activeButtonDraft !== previewDraft || previewDraft.images.default !== previewImages
      || previewDraft.texts.default !== previewTexts) return;
    const control = elements.buttonLiveControl;
    control.style.width = `${size.width}px`;
    control.style.height = `${size.height}px`;
    control.style.maxWidth = 'none';
    control.style.maxHeight = 'none';
    control.style.minWidth = '0';
    control.style.minHeight = '0';
    // 固定逻辑矩形即使大于预览窗口，也以窗口中心为原点布局，不让 grid 隐式轨道撑偏。
    control.style.position = 'absolute';
    control.style.left = '50%';
    control.style.top = '50%';
    const fit = Math.min(1, Math.max(1, elements.buttonLiveCanvas.clientWidth - 64) / size.width,
      Math.max(1, elements.buttonLiveCanvas.clientHeight - 64) / size.height);
    control.style.transformOrigin = 'center';
    control.style.transform = `translate(-50%, -50%) scale(${fit})`;
  });
  // 子控件与主按钮直接处于同一层叠上下文，坐标从主按钮左上角开始计算。
  elements.buttonLiveControl.replaceChildren();
  if (!image && !text) {
    const placeholder = document.createElement('span');
    placeholder.className = 'button-state-placeholder';
    placeholder.textContent = '▧';
    elements.buttonLiveControl.append(placeholder);
    renderButtonLiveChildren(highlightedChildId, layerRenderOrder, activeButtonDraft.baseWidth, activeButtonDraft.baseHeight);
    return;
  }
  if (image) {
    const previewImage = document.createElement('img');
    previewImage.src = image.objectUrl;
    previewImage.alt = `${state} 状态预览`;
    previewImage.style.position = 'relative';
    // 主图铺满逻辑设计矩形，外层统一执行预览 zoom，子控件坐标不变。
    previewImage.style.width = '100%';
    previewImage.style.height = '100%';
    previewImage.style.objectFit = 'fill';
    // 与场景画布使用完全相同的层级槽位：主图占当前层，状态文字占下一槽，
    // 不能再乘以 2，否则主节点移动后可能跨过本应位于它前方的子控件。
    previewImage.style.zIndex = String(baseLayerOrder);
    elements.buttonLiveControl.append(previewImage);
  }
  if (text) {
    const previewText = document.createElement('span');
    previewText.className = 'button-live-state-text';
    previewText.textContent = text.text || '示例文字';
    previewText.style.zIndex = String(baseLayerOrder + 1);
    previewText.style.fontFamily = text.style?.family || 'Microsoft YaHei';
    previewText.style.fontSize = `${Math.max(1, Number(text.style?.size) || 36)}px`;
    previewText.style.fontWeight = text.style?.weight || '700';
    previewText.style.fontStyle = text.style?.italic ? 'italic' : 'normal';
    previewText.style.textAlign = text.style?.align || 'center';
    previewText.style.color = text.style?.color || '#ffffff';
    previewText.style.textShadow = getFontTextEffects(text.style ?? {});
    elements.buttonLiveControl.append(previewText);
  }
  renderButtonLiveChildren(highlightedChildId, layerRenderOrder, activeButtonDraft.baseWidth, activeButtonDraft.baseHeight);
}

// 按钮状态文字与画布字体控件一样使用真实字体度量。这里只决定编辑器预览框，
// 不会改变按钮导出数据、文字字号或用户设定的显示内容。
function measureButtonStateTextForPreview(text) {
  const style = text?.style ?? {};
  const size = Math.max(1, Number(style.size) || 36);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  context.font = `${style.italic ? 'italic ' : ''}${style.weight || '700'} ${size}px "${style.family || 'Microsoft YaHei'}"`;
  const lines = String(text?.text || '示例文字').split(/\r?\n/);
  const widest = lines.reduce((width, line) => Math.max(width, context.measureText(line).width), 0);
  const metrics = context.measureText(lines[0] || '示例文字');
  const lineHeight = Math.max(size, (metrics.actualBoundingBoxAscent || size) + (metrics.actualBoundingBoxDescent || 0));
  return {
    width: Math.max(54, Math.ceil(widest + 24)),
    height: Math.max(34, Math.ceil(lineHeight * Math.max(1, lines.length) + 16)),
  };
}

function getButtonChildTextBounds(layer, baseWidth, baseHeight) {
  const defaultWidth = Math.max(20, Number(layer.width) || 180);
  const defaultHeight = Math.max(20, Number(layer.height) || 64);
  const isLegacyDefault = layer.fitToButton === undefined
    && Number(layer.x ?? 0) === 0
    && Number(layer.y ?? 0) === 0
    && defaultWidth === 180
    && defaultHeight === 64;
  const shouldCoverButton = layer.fitToButton === true || isLegacyDefault;
  const width = Number(baseWidth);
  const height = Number(baseHeight);
  if (shouldCoverButton && Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  return { width: defaultWidth, height: defaultHeight };
}

function renderButtonLiveChildren(highlightedChildId, layerRenderOrder = getButtonLayerRenderOrder(buttonChildLayerManager.list()), baseWidth = null, baseHeight = null) {
  if (!elements.buttonLiveControl) return;
  const isDisabled = elements.buttonPreviewDisabled.checked;
  const fragment = document.createDocumentFragment();
  // z-index 必须取自完整层栈。不能先筛掉主节点再重新编号，否则主节点移动后会与子控件错层。
  layerRenderOrder.forEach(({ layer, zIndex }) => {
      if (layer.locked) return;
      if (layer.disabledOnly && !isDisabled) return;
      const classNames = `button-live-child-${layer.type === '文字' ? 'text' : 'image'}${highlightedChildId && highlightedChildId !== layer.id ? ' is-dimmed' : ''}${highlightedChildId === layer.id ? ' is-highlighted' : ''}`;
      let node = null;
      if (layer.type === '贴图' && layer.image?.objectUrl) {
        node = document.createElement('span');
        const image = document.createElement('img');
        image.src = layer.image.objectUrl;
        image.alt = '';
        image.draggable = false;
        node.append(image);
      } else if (layer.type === '文字') {
        const style = layer.style ?? {};
        node = document.createElement('span');
        const content = document.createElement('span');
        content.className = 'button-live-child-text-content';
        content.textContent = layer.text || '示例文字';
        node.append(content);
        node.style.fontFamily = style.family ?? 'Microsoft YaHei';
        node.style.fontSize = `${Math.max(1, Number(style.size) || 36)}px`;
        node.style.fontWeight = style.weight ?? '700';
        node.style.fontStyle = style.italic ? 'italic' : 'normal';
        node.style.textAlign = style.align ?? 'center';
        content.style.alignContent = style.verticalAlign ?? 'center';
        node.style.color = style.color ?? '#ffffff';
        const shadows = [];
        if (style.strokeEnabled) shadows.push(...createFontOutlineShadows(style.strokeColor ?? '#111827', Number(style.strokeWidth) || 0));
        if (style.shadowEnabled) shadows.push(`${Number(style.shadowX) || 0}px ${Number(style.shadowY) || 0}px ${Math.max(0, Number(style.shadowBlur) || 0)}px ${style.shadowColor ?? '#000000'}`);
        node.style.textShadow = shadows.join(', ');
        const bounds = getButtonChildTextBounds(layer, baseWidth, baseHeight);
        node.style.width = `${bounds.width}px`;
        node.style.height = `${bounds.height}px`;
        node.style.whiteSpace = 'pre-wrap';
        node.style.overflowWrap = 'anywhere';
      }
      if (!node) return;
      node.className = classNames;
      node.dataset.buttonChildId = layer.id;
      if (layer.type === '贴图') node.dataset.buttonChildImageId = layer.id;
      node.style.zIndex = String(zIndex);
      node.style.left = `${layer.x ?? 0}px`;
      node.style.top = `${layer.y ?? 0}px`;
      // 普通贴图没有固定宽高，null 只表示“按原始贴图尺寸渲染”。
      // Number(null) 会得到 0，之前因此被错误压缩成 1×1 像素。
      /* 停用旧图片矩形基准：图片缩放不得复用文字/形状的 width/height。
      const hasExplicitImageRectangle = layer.type === '贴图'
        && layer.width !== null && layer.width !== undefined && layer.width !== ''
        && layer.height !== null && layer.height !== undefined && layer.height !== ''
        && Number.isFinite(Number(layer.width)) && Number.isFinite(Number(layer.height));
      if (hasExplicitImageRectangle) {
        node.style.width = `${Math.max(1, Number(layer.width))}px`;
        node.style.height = `${Math.max(1, Number(layer.height))}px`;
      }
      */
      if (layer.type === '贴图') {
        const image = node.firstElementChild;
        // 图片与控制柄必须共享明确的本地矩形，不能让绝对定位外框自行收缩计算。
        // 加载完成只更新当前节点的尺寸，不回写草稿，更不重建整幅预览。
        node.style.visibility = 'hidden';
        image.onload = () => {
          if (!image.naturalWidth || !image.naturalHeight) return;
          node.style.width = `${image.naturalWidth}px`;
          node.style.height = `${image.naturalHeight}px`;
          node.style.removeProperty('visibility');
        };
        if (image.complete) image.onload();
      }
      node.style.transformOrigin = 'top left';
      node.style.transform = `scale(${layer.scaleX ?? 1}, ${layer.scaleY ?? 1})`;
      if (layer.type === '文字' && layer.id === activeButtonChildTextId && !elements.buttonChildTextEditor.hidden) {
        ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach((handle) => {
          const resizeHandle = document.createElement('i');
          resizeHandle.className = 'button-child-text-resize-handle';
          resizeHandle.dataset.buttonChildTextResizeHandle = handle;
          resizeHandle.setAttribute('aria-hidden', 'true');
          node.append(resizeHandle);
        });
      }
      // 旧条件包含 layer.image?.source === 'shapes'，普通图片同样需要八个 Scale 控制柄。
      if (layer.type === '贴图' && layer.id === activeButtonChildImageId && !elements.buttonChildImageEditor.hidden) {
        ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach((handle) => {
          const resizeHandle = document.createElement('i');
          resizeHandle.className = 'button-child-image-resize-handle';
          resizeHandle.dataset.buttonChildImageResizeHandle = handle;
          resizeHandle.setAttribute('aria-hidden', 'true');
          node.append(resizeHandle);
        });
      }
      fragment.append(node);
    });
  // 不能通过额外容器插入子控件。Chromium 对 display: contents 与绝对
  // 定位/堆叠的组合会丢掉可见层，导致列表存在而画布没有贴图。
  elements.buttonLiveControl
    .querySelectorAll('[data-button-child-id]')
    .forEach((node) => node.remove());
  elements.buttonLiveControl.append(fragment);
}

function isButtonPreviewInteractionEnabled() {
  // 普通按钮编辑页照常预览状态；子控件管理/编辑页只有主节点被明确选中才允许互动。
  const editingChildren = !elements.buttonChildManager.hidden || !elements.buttonChildImageEditor.hidden || !elements.buttonChildTextEditor.hidden;
  return !editingChildren || buttonPreviewMainNodeInteractive;
}

function getButtonStateLabel(state) {
  return ({ default: '默认状态', hover: '悬浮状态', pressed: '按下状态', disabled: '禁用状态' })[state] ?? '按钮状态';
}

function clearButtonResourcePickerPreviews() {
  buttonPickerObjectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
  buttonPickerObjectUrls.clear();
}

function openButtonResourcePicker(state) {
  if (!activeButtonDraft || !state) return;
  activeButtonChildImageId = null;
  elements.buttonResourcePickerDialog.querySelector('.button-resource-picker-tabs').hidden = false;
  document.querySelector('#buttonResourcePickerTitle').textContent = '选择按钮状态贴图';
  elements.buttonResourcePickerDialog.querySelector('.button-resource-picker-footer span').textContent = '仅显示左侧“贴图”资源区可用的素材';
  elements.buttonResourcePickerSearch.placeholder = '筛选贴图';
  activeButtonPickerState = state;
  activeButtonPickerTab = boundResources ? 'native' : 'custom';
  elements.buttonResourcePickerState.textContent = `为“${getButtonStateLabel(state)}”选择资源区贴图`;
  elements.buttonResourcePickerSearch.value = '';
  renderButtonResourcePicker();
  if (!elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.showModal();
}

// 这不是“选择文字控件”：每个按钮状态拥有独立的文字定义，沿用新建文字控件的编辑表单。
function openButtonStateTextEditor(state) {
  if (!activeButtonDraft || !state) return;
  activeButtonTextState = state;
  editingFontComponentId = null;
  const text = activeButtonDraft.texts?.[state] ?? null;
  if (text) setTextEditorValues(text);
  else resetTextEditorValues();
  elements.textComponentName.value = text?.name ?? `${getButtonStateLabel(state)}文字`;
  elements.textEditorTitle.textContent = text ? `编辑${getButtonStateLabel(state)}文字` : `新建${getButtonStateLabel(state)}文字`;
  elements.createFontComponent.textContent = text ? '保存按钮文字' : '创建按钮文字';
  elements.createFontComponent.disabled = false;
  renderButtonTextFormatFollowActions();
  textComponentPreview.render();
  if (!elements.textEditorDialog.open) elements.textEditorDialog.showModal();
}

// 按钮四种状态的文字内容各自独立；这里仅把选中状态的视觉格式复制到当前编辑表单，
// 不覆盖当前状态的文字内容和控件名称。
function renderButtonTextFormatFollowActions() {
  const panel = elements.buttonTextFormatFollow;
  const buttons = elements.buttonTextFormatFollowButtons;
  if (!panel || !buttons) return;
  const currentState = activeButtonTextState;
  if (!activeButtonDraft || !currentState) {
    panel.hidden = true;
    buttons.replaceChildren();
    return;
  }
  const fragment = document.createDocumentFragment();
  buttonImageStates.filter((state) => state !== currentState).forEach((state) => {
    const source = activeButtonDraft.texts?.[state] ?? null;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.followButtonTextFormat = state;
    button.textContent = `跟随${getButtonStateLabel(state).replace('状态', '')}格式`;
    button.disabled = !source;
    button.title = source ? `使用${getButtonStateLabel(state)}文字的字体、颜色、描边与阴影格式` : `${getButtonStateLabel(state)}尚未设置文字`;
    fragment.append(button);
  });
  buttons.replaceChildren(fragment);
  panel.hidden = false;
}

function followButtonTextFormat(sourceState) {
  const source = activeButtonDraft?.texts?.[sourceState];
  if (!activeButtonTextState || !source) return;
  setTextEditorStyleValues(source.style ?? {});
  textComponentPreview.render();
}

function createButtonPickerItem(source) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'button-resource-picker-item';
  item.dataset.buttonPickerResource = 'true';
  item._buttonPickerSource = source;
  const thumbnail = document.createElement('span');
  thumbnail.className = 'button-resource-picker-thumb';
  const image = document.createElement('img');
  image.src = source.objectUrl;
  image.alt = '';
  thumbnail.append(image);
  const label = document.createElement('span');
  const name = document.createElement('b');
  name.textContent = source.name;
  const detail = document.createElement('small');
  detail.textContent = source.detail;
  label.append(name, detail);
  item.append(thumbnail, label);
  return item;
}

function renderButtonResourcePicker() {
  if (!elements.buttonResourcePickerDialog.open && !activeButtonPickerState && !activeButtonChildImageId) return;
  const renderVersion = ++buttonPickerRenderVersion;
  clearButtonResourcePickerPreviews();
  const query = elements.buttonResourcePickerSearch.value.trim();
  elements.buttonResourcePickerList.replaceChildren();
  document.querySelectorAll('[data-button-picker-tab]').forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.buttonPickerTab === activeButtonPickerTab);
  });

  if (activeButtonPickerTab === 'custom') {
    const assets = customAssetLibrary.assets.filter((asset) => matchesPinyinResourceSearch(query, asset.name, asset.id));
    const importButton = document.createElement('button');
    importButton.type = 'button';
    importButton.className = 'button-resource-picker-import';
    importButton.dataset.importButtonPickerCustomImage = 'true';
    importButton.textContent = '＋ 导入自定义贴图';
    elements.buttonResourcePickerList.append(importButton);
    if (!assets.length) {
      const empty = document.createElement('p');
      empty.className = 'button-resource-picker-empty';
      empty.textContent = query ? '没有匹配的自定义贴图。' : '尚未导入自定义贴图。';
      elements.buttonResourcePickerList.append(empty);
      return;
    }
    assets.forEach((asset) => elements.buttonResourcePickerList.append(createButtonPickerItem({
      id: asset.id, name: asset.name, detail: '自定义贴图', source: 'custom', objectUrl: asset.objectUrl, ownsObjectUrl: false,
    })));
    return;
  }

  if (activeButtonPickerTab === 'shapes') {
    const assets = shapeAssetLibrary.list().filter((asset) => (
      matchesPinyinResourceSearch(query, asset.name, asset.id, asset.typeLabel, shapeKindLabel(asset.kind))
    ));
    const createButton = document.createElement('button');
    createButton.type = 'button';
    createButton.className = 'button-resource-picker-import';
    createButton.dataset.createShapeAsset = 'true';
    createButton.textContent = '＋ 新增形状贴图';
    elements.buttonResourcePickerList.append(createButton);
    if (!assets.length) {
      const empty = document.createElement('p');
      empty.className = 'button-resource-picker-empty';
      empty.textContent = query ? '没有匹配的形状贴图。' : '尚未新增形状贴图。';
      elements.buttonResourcePickerList.append(empty);
      return;
    }
    assets.forEach((asset) => elements.buttonResourcePickerList.append(createButtonPickerItem({
      id: asset.id,
      name: asset.name,
      detail: `形状贴图 · ${shapeKindLabel(asset.kind)}`,
      source: 'shapes',
      objectUrl: asset.objectUrl,
      ownsObjectUrl: false,
    })));
    return;
  }

  if (!boundResources) {
    elements.buttonResourcePickerList.textContent = '原生贴图尚未绑定，请先在左侧贴图目录绑定 resources.xml 与 images 文件夹。';
    return;
  }

  const resources = listImageResources(boundResources.manifest).filter((resource) => {
    const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
    return matchesPinyinResourceSearch(query, resource.id, catalogEntry?.address, catalogEntry?.name);
  });
  if (!resources.length) {
    elements.buttonResourcePickerList.textContent = '没有匹配的原生贴图。';
    return;
  }
  resources.forEach((resource) => {
    const catalogEntry = ddImageCatalog.find((entry) => entry.name === resource.id);
    const loading = document.createElement('div');
    loading.className = 'button-resource-picker-loading';
    loading.textContent = `${resource.id.replace(/^IMAGE_/, '')} · 读取中…`;
    elements.buttonResourcePickerList.append(loading);
    void loadPreviewForResource(resource, boundResources.binding).then((preview) => {
      if (!preview || renderVersion !== buttonPickerRenderVersion || !elements.buttonResourcePickerDialog.open) {
        if (preview) URL.revokeObjectURL(preview.objectUrl);
        return;
      }
      buttonPickerObjectUrls.add(preview.objectUrl);
      const item = createButtonPickerItem({
        // [DIY导出-原生资源组] 逻辑 ID 用于找到 DelayLoad 组，地址用于游戏实际绘制。
        id: resource.id,
        name: resource.id.replace(/^IMAGE_/, ''),
        detail: catalogEntry?.address ?? resource.id,
        source: 'native',
        address: catalogEntry?.address ?? null,
        resourceGroup: resource.resourceGroup ?? null,
        objectUrl: preview.objectUrl,
        ownsObjectUrl: true,
      });
      loading.replaceWith(item);
    }).catch(() => {
      if (renderVersion === buttonPickerRenderVersion) loading.textContent = `${resource.id.replace(/^IMAGE_/, '')} · 未找到文件`;
    });
  });
}

async function cloneSelectedButtonImage(source) {
  // 左侧资源栏只是模板库：原生预览、自定义贴图和形状贴图都可能在切换目录、
  // 删除模板或关闭选择器时释放 URL。按钮一旦使用，必须拥有独立副本。
  if (!source?.objectUrl) return source;
  try {
    const response = await fetch(source.objectUrl);
    const blob = await response.blob();
    return { ...source, objectUrl: URL.createObjectURL(blob), ownsObjectUrl: true };
  } catch {
    return source;
  }
}

async function selectButtonResource(source) {
  if (!activeButtonDraft || !source) return;
  const targetDraft = activeButtonDraft;
  const targetChildId = activeButtonChildImageId;
  const targetState = activeButtonPickerState;
  // 按钮状态和子控件都建立独占副本，不能继续引用左侧模板资源的 URL。
  const selectedSource = await cloneSelectedButtonImage(source);
  if (activeButtonDraft !== targetDraft) return;
  if (targetChildId) {
    const child = buttonChildLayerManager.setImage(targetChildId, selectedSource);
    if (!child) return;
    if (child.image?.ownsObjectUrl) buttonPickerObjectUrls.delete(child.image.objectUrl);
    elements.buttonResourcePickerDialog.close();
    renderButtonChildImageEditor();
    return;
  }
  if (!targetState) return;
  const image = buttonComponentLibrary.setDraftImage(targetDraft, targetState, selectedSource);
  if (!image) return;
  if (image.ownsObjectUrl) buttonPickerObjectUrls.delete(image.objectUrl);
  renderButtonDraftImage(targetState, image);
  elements.buttonComponentMessage.textContent = targetState === 'default' ? '默认状态贴图已就绪。' : '';
  elements.createButtonComponent.disabled = !activeButtonDraft.images.default && !activeButtonDraft.texts.default;
  elements.buttonResourcePickerDialog.close();
}

// 创建或保存同一个按钮控件资源；画布节点只通过 componentId 引用它。
async function createButtonComponentFromDraft() {
  // [DIY新增-异步按钮参数历史基线] 尺寸测量含 await，先保存确认前快照，完成写入后再提交历史。
  const historyBefore = captureProjectHistorySnapshot();
  if (!activeButtonDraft?.images.default && !activeButtonDraft?.texts?.default) {
    elements.buttonComponentMessage.textContent = '请先选择默认状态贴图或文字。';
    return;
  }

  const name = elements.buttonComponentName.value.trim() || `按钮控件 ${buttonComponentLibrary.list().length + 1}`;
  if (hasReservedSearchCharacter(name)) {
    elements.buttonComponentMessage.textContent = reservedSearchCharacterMessage;
    return;
  }
  // 保存逻辑设计尺寸，不保存 fit 后的屏幕像素；等待时关闭/切换草稿则放弃此次保存。
  const draft = activeButtonDraft;
  const dimensions = await resolveButtonDesignSize(draft, readImageDimensions, measureButtonStateTextForPreview);
  if (!dimensions || activeButtonDraft !== draft) return;
  draft.baseWidth = dimensions.width;
  draft.baseHeight = dimensions.height;
  const editingNode = editingButtonNodeId ? getNode(editingButtonNodeId) : null;
  const component = editingNode?.type === '按钮'
    ? createButtonNodeComponentSnapshot(editingNode, activeButtonDraft, name)
    : (editingButtonComponentId
      ? buttonComponentLibrary.updateDraft(editingButtonComponentId, activeButtonDraft, name)
      : buttonComponentLibrary.addDraft(activeButtonDraft, name));
  if (!component) {
    elements.buttonComponentMessage.textContent = '按钮控件创建失败，请重新选择默认状态内容。';
    return;
  }

  if (editingNode) {
    // 节点持有独立快照；不更新左侧模板库，也不影响其他画布按钮。
    editingNode.buttonComponent = component;
  }

  // [DIY新增-按钮控件制作器] 成功创建后将草稿图片所有权交给资源库，关闭弹窗时不再释放这些预览 URL。
  activeButtonDraft = null;
  editingButtonComponentId = null;
  editingButtonNodeId = null;
  elements.buttonEditorDialog.close();
  if (activeResourceFolder === 'button') renderButtonFolder();
  renderSceneNodes();
  selectNode(activeNodeId);
  // [DIY新增-异步按钮参数历史提交] 只在按钮模板/节点参数真正保存成功后写入一条历史。
  recordProjectHistoryFromSnapshot(historyBefore);
}

// [DIY停用-按钮编辑器参数布局] 保留第二阶段旧版按钮资源目录占位实现，当前由控件资源列表接替。
/*
function renderButtonFolder() {
  activeResourceFolder = 'button';
  setResourceBindingVisibility(false);
  renderAssetTitle('button');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="按钮">＋ 新增按钮</button>';
}
*/

// [DIY新增-按钮控件资源栏] 将已创建的按钮控件显示为资源项，供后续接入拖拽画布功能。
function renderButtonFolder() {
  activeResourceFolder = 'button';
  setResourceBindingVisibility(false);
  renderAssetTitle('button');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '';

  if (!pinnedButtonComponentId) {
    const addButton = document.createElement('button');
    addButton.className = 'import-custom-image';
    addButton.type = 'button';
    addButton.dataset.componentPlaceholder = '按钮';
    addButton.textContent = '＋ 新增按钮控件';
    elements.assetList.append(addButton);
  }

  const components = buttonComponentLibrary.list().filter((component) => (
    pinnedButtonComponentId ? component.id === pinnedButtonComponentId : true
  ));
  if (!components.length) {
    const empty = document.createElement('div');
    empty.className = 'button-resource-empty';
    empty.textContent = '创建的按钮控件会显示在这里';
    elements.assetList.append(empty);
    return;
  }

  components.forEach((component) => elements.assetList.append(createButtonResourceItem(component)));
}

function requestDeleteButtonComponent(componentId) {
  const component = buttonComponentLibrary.get(componentId);
  if (!component) return;
  pendingButtonDeleteId = component.id;
  pendingFontDeleteId = null;
  elements.buttonDeleteTitle.textContent = '删除按钮控件？';
  elements.buttonDeleteMessage.textContent = `确定删除“${component.name}”吗？删除后将无法继续编辑此按钮控件。`;
  if (!elements.buttonDeleteDialog.open) elements.buttonDeleteDialog.showModal();
}

function confirmDeleteButtonComponent() {
  if (!pendingButtonDeleteId && !pendingFontDeleteId) return;
  const historyBefore = captureProjectHistorySnapshot();
  const removed = pendingButtonDeleteId
    ? buttonComponentLibrary.remove(pendingButtonDeleteId)
    : fontComponentLibrary.remove(pendingFontDeleteId);
  pendingButtonDeleteId = null;
  pendingFontDeleteId = null;
  elements.buttonDeleteDialog.close();
  if (activeResourceFolder === 'button') renderButtonFolder();
  if (activeResourceFolder === 'text') renderTextFolder();
  renderSceneNodes();
  selectNode(activeNodeId);
  if (removed) recordProjectHistoryFromSnapshot(historyBefore);
}

function renderTextFolder() {
  activeResourceFolder = 'text';
  setResourceBindingVisibility(false);
  renderAssetTitle('text');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = '<button class="import-custom-image" type="button" data-component-placeholder="文字">＋ 新增字体控件</button>';

  const components = fontComponentLibrary.list();
  if (!components.length) {
    const empty = document.createElement('div');
    empty.className = 'button-resource-empty';
    empty.textContent = '创建的字体控件会显示在这里';
    elements.assetList.append(empty);
    return;
  }
  components.forEach((component) => elements.assetList.append(createFontResourceItem(component)));
}

function createFontResourceItem(component) {
  const item = document.createElement('div');
  item.className = 'button-resource-item font-resource-item';
  item.dataset.fontComponentId = component.id;
  item.tabIndex = 0;
  item.setAttribute('aria-label', `${component.name}，字体控件资源`);

  const preview = document.createElement('span');
  preview.className = 'font-resource-preview';
  preview.textContent = 'T';
  preview.style.fontFamily = component.style.family;
  preview.style.fontWeight = component.style.weight;
  preview.style.fontStyle = component.style.italic ? 'italic' : 'normal';
  preview.style.color = component.style.color;

  const description = document.createElement('span');
  description.className = 'button-resource-description';
  const title = document.createElement('b');
  title.textContent = component.name;
  const subtitle = document.createElement('small');
  subtitle.textContent = `${component.style.family} · ${component.style.size}px`;
  description.append(title, subtitle);
  const actions = document.createElement('span');
  actions.className = 'button-resource-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.dataset.editFontComponent = component.id;
  edit.textContent = '编辑';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'is-delete';
  remove.dataset.deleteFontComponent = component.id;
  remove.textContent = '删除';
  actions.append(edit, remove);
  const main = document.createElement('div');
  main.className = 'button-resource-main';
  main.append(preview, description, actions);
  item.append(main);
  return item;
}

function isImageFile(file) {
  if (!file) return false;
  if (file.type?.startsWith('image/')) return true;
  return /\.(?:apng|avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(file.name ?? '');
}

function hasExternalFiles(dataTransfer) {
  return Boolean(dataTransfer?.types && [...dataTransfer.types].includes('Files'));
}

function importCustomImageFiles(files) {
  const imageFiles = [...files].filter(isImageFile);
  if (!imageFiles.length) return false;
  const historyBefore = captureProjectHistorySnapshot();
  const imported = customAssetLibrary.importFiles(imageFiles);
  if (!imported.length) return false;
  if (elements.buttonResourcePickerDialog.open && activeButtonPickerTab === 'custom') renderButtonResourcePicker();
  if (activeResourceFolder === 'custom') renderCustomImageFolder();
  else if (activeResourceFolder === 'images') renderImageFolder();
  else if (activeResourceFolder === 'root') renderResourceRoot();
  const historyLabel = imported.length === 1
    ? `新增贴图 ${imported[0].name}`
    : `批量新增贴图 ${imported.length} 个`;
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel });
  return true;
}

function currentFontComponentDefinition() {
  return {
    name: elements.textComponentName.value,
    text: elements.textComponentContent.value,
    style: {
      family: elements.textFontFamily.value,
      fontResourceId: elements.textFontFamily.selectedOptions[0]?.dataset.fontResourceId ?? null,
      size: elements.textFontSize.value,
      weight: elements.textFontWeight.value,
      italic: elements.textFontItalic.checked,
      align: elements.textAlign.value,
      verticalAlign: elements.textVerticalAlign.value,
      color: elements.textColor.value,
      strokeEnabled: elements.textStrokeEnabled.checked,
      strokeColor: elements.textStrokeColor.value,
      strokeWidth: elements.textStrokeWidth.value,
      shadowEnabled: elements.textShadowEnabled.checked,
      shadowColor: elements.textShadowColor.value,
      shadowX: elements.textShadowX.value,
      shadowY: elements.textShadowY.value,
      shadowBlur: elements.textShadowBlur.value,
    },
  };
}

function replaceFontFamilyOptions(families) {
  const selected = elements.textFontFamily.value;
  elements.textFontFamily.replaceChildren();
  families.forEach((entry) => {
    const family = typeof entry === 'string' ? entry : entry.family;
    const option = document.createElement('option');
    option.value = family;
    option.textContent = typeof entry === 'string' ? family : entry.label;
    elements.textFontFamily.append(option);
  });
  customFontLibrary.list().forEach((font) => {
    const option = document.createElement('option');
    option.value = font.family;
    option.textContent = `自定义 · ${font.name}`;
    option.dataset.fontResourceId = font.id;
    elements.textFontFamily.append(option);
  });
  elements.textFontFamily.value = [...elements.textFontFamily.options].some((option) => option.value === selected) ? selected : elements.textFontFamily.options[0]?.value ?? '';
  replaceNodeFontFamilyOptions(families);
  const child = getActiveButtonChildText();
  if (child) syncButtonChildTextFontOptions(child.style?.family ?? elements.textFontFamily.value);
  textComponentPreview.render();
}

function replaceNodeFontFamilyOptions(families) {
  const node = activeNodeId ? getNode(activeNodeId) : null;
  const component = getFontNodeComponent(node);
  const selected = component?.style?.family ?? elements.nodeFontFamily.value;
  elements.nodeFontFamily.replaceChildren();
  const effectiveFamilies = families?.length ? families : ['Microsoft YaHei', 'SimSun', 'SimHei', 'KaiTi', 'FangSong', 'Segoe UI', 'Arial', 'Times New Roman', 'Courier New'];
  effectiveFamilies.forEach((entry) => {
    const option = document.createElement('option');
    option.value = typeof entry === 'string' ? entry : entry.family;
    option.textContent = typeof entry === 'string' ? entry : entry.label;
    elements.nodeFontFamily.append(option);
  });
  customFontLibrary.list().forEach((font) => {
    const option = document.createElement('option');
    option.value = font.family;
    option.textContent = `自定义 · ${font.name}`;
    option.dataset.fontResourceId = font.id;
    elements.nodeFontFamily.append(option);
  });
  if (selected && ![...elements.nodeFontFamily.options].some((option) => option.value === selected)) {
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = selected;
    option.dataset.fontResourceId = component?.style?.fontResourceId ?? '';
    elements.nodeFontFamily.append(option);
  }
  elements.nodeFontFamily.value = selected || elements.nodeFontFamily.options[0]?.value || '';
}

function appendCustomFontOption(font, { select = true } = {}) {
  const option = document.createElement('option');
  option.value = font.family;
  option.textContent = `自定义 · ${font.name}`;
  option.dataset.fontResourceId = font.id;
  option.selected = select;
  elements.textFontFamily.append(option);
  replaceNodeFontFamilyOptions(projectFontResolver.getSystemCatalog().families);
  textComponentPreview.render();
}

/* [DIY停用-单字体文件导入] 原实现每次只处理 FileList 的第一项；保留旧代码供回溯，多选导入改由下方 loadCustomFontFiles 负责。
async function loadCustomFontFile(file, target = 'text') {
  const trigger = target === 'button-child' ? elements.buttonChildLoadCustomFont : (target === 'node' ? elements.nodeLoadCustomFont : elements.loadCustomFont);
  trigger.disabled = true;
  trigger.textContent = '加载中…';
  try {
    const font = await customFontLibrary.addFile(file);
    if (!font) return;
    appendCustomFontOption(font, { select: target !== 'button-child' });
    if (target === 'button-child') {
      syncButtonChildTextFontOptions(font.family);
      updateButtonChildTextDefinition();
    }
    if (target === 'node') {
      replaceNodeFontFamilyOptions(projectFontResolver.getSystemCatalog().families);
      elements.nodeFontFamily.value = font.family;
      updateSelectedFontNodeFamily();
    }
    trigger.textContent = `已加载 ${customFontLibrary.list().length}`;
    trigger.title = `${font.name} 已加入字体下拉框`;
  } catch {
    trigger.textContent = '字体加载失败';
    trigger.title = '请确认字体文件格式正确且浏览器允许加载';
  } finally {
    trigger.disabled = false;
  }
}
*/

// [DIY新增-字体控件多文件导入] 逐个加载用户一次选中的所有字体文件；单个文件失败不阻断其余字体。
async function loadCustomFontFiles(files, target = 'text') {
  const list = Array.from(files || []);
  if (!list.length) return;
  const trigger = target === 'button-child' ? elements.buttonChildLoadCustomFont : (target === 'node' ? elements.nodeLoadCustomFont : elements.loadCustomFont);
  const loadedFonts = [];
  const failedFiles = [];
  trigger.disabled = true;
  trigger.textContent = `加载中 0/${list.length}…`;
  try {
    for (let index = 0; index < list.length; index += 1) {
      const file = list[index];
      try {
        const font = await customFontLibrary.addFile(file);
        if (!font) {
          failedFiles.push(file.name || `第 ${index + 1} 个文件`);
        } else {
          loadedFonts.push(font);
          appendCustomFontOption(font, { select: target !== 'button-child' });
          if (target === 'button-child') {
            syncButtonChildTextFontOptions(font.family);
            updateButtonChildTextDefinition();
          }
          if (target === 'node') {
            replaceNodeFontFamilyOptions(projectFontResolver.getSystemCatalog().families);
            elements.nodeFontFamily.value = font.family;
            updateSelectedFontNodeFamily();
          }
        }
      } catch {
        failedFiles.push(file.name || `第 ${index + 1} 个文件`);
      }
      trigger.textContent = `加载中 ${index + 1}/${list.length}…`;
    }

    if (loadedFonts.length) {
      trigger.textContent = `已加载 ${customFontLibrary.list().length}`;
      trigger.title = `本次成功加载 ${loadedFonts.length} 个字体文件${failedFiles.length ? `，${failedFiles.length} 个文件失败` : ''}`;
    } else {
      trigger.textContent = '字体加载失败';
      trigger.title = failedFiles.length
        ? `以下字体文件加载失败：${failedFiles.join('、')}`
        : '请确认所选字体文件格式正确且浏览器允许加载';
    }
  } finally {
    trigger.disabled = false;
  }
}

async function loadCustomFontDirectory(files) {
  const list = Array.from(files || []);
  const directoryName = list.find((file) => file.webkitRelativePath)?.webkitRelativePath?.split('/')[0] || '已选择字体目录';
  try {
    const fonts = await customFontLibrary.addFiles(list, { label: directoryName });
    if (!fonts.length) return;
    const catalog = projectFontResolver.getSystemCatalog();
    replaceFontFamilyOptions(catalog.families.length ? catalog.families : []);
    elements.loadCustomFont.textContent = `已加载 ${customFontLibrary.list().length}`;
  } catch {
    showProjectFileMessage('字体目录中存在无法加载的字体文件。');
  }
}

async function loadSystemFontFamilies(target = 'text') {
  const trigger = target === 'button-child' ? elements.buttonChildReadSystemFonts : (target === 'node' ? elements.nodeReadSystemFonts : elements.readSystemFonts);
  trigger.disabled = true;
  trigger.textContent = '读取中…';
  try {
    return applySystemFontCatalog(await readSystemFontFamilies());
  } finally {
    // 按钮始终保留固定动作文案；读取结果只体现在下拉列表、title 与工程读取进度中。
    trigger.textContent = '读取系统字体';
    trigger.title = hasLoadedSystemFontCatalog()
      ? '已读取浏览器允许访问的系统字体'
      : '尚未取得系统字体访问权限，点击可再次请求';
    trigger.disabled = false;
  }
}

function applySystemFontCatalog(catalog) {
  const normalizedCatalog = projectFontResolver.setSystemCatalog(catalog);
  replaceFontFamilyOptions(normalizedCatalog.families);
  return normalizedCatalog;
}

function hasLoadedSystemFontCatalog() {
  return projectFontResolver.getSystemCatalog()?.source === 'system';
}

function setTextEditorValues(component) {
  const { style } = component;
  elements.textComponentName.value = component.name;
  elements.textComponentContent.value = component.text;
  setTextEditorStyleValues(style);
}

function setTextEditorStyleValues(style) {
  const normalizedStyle = {
    family: 'Microsoft YaHei',
    size: 36,
    weight: '700',
    italic: false,
    align: 'center',
    verticalAlign: 'center',
    color: '#ffffff',
    strokeEnabled: false,
    strokeColor: '#111827',
    strokeWidth: 2,
    shadowEnabled: false,
    shadowColor: '#000000',
    shadowX: 2,
    shadowY: 2,
    shadowBlur: 0,
    ...style,
  };
  const hasFamily = [...elements.textFontFamily.options].some((option) => option.value === normalizedStyle.family);
  if (!hasFamily) {
    const option = document.createElement('option');
    option.value = normalizedStyle.family;
    option.textContent = normalizedStyle.family;
    option.dataset.fontResourceId = normalizedStyle.fontResourceId ?? '';
    elements.textFontFamily.append(option);
  }
  elements.textFontFamily.value = normalizedStyle.family;
  elements.textFontSize.value = normalizedStyle.size;
  elements.textFontWeight.value = normalizedStyle.weight;
  elements.textFontItalic.checked = normalizedStyle.italic;
  elements.textAlign.value = normalizedStyle.align;
  elements.textVerticalAlign.value = normalizedStyle.verticalAlign;
  elements.textColor.value = normalizedStyle.color;
  elements.textStrokeEnabled.checked = normalizedStyle.strokeEnabled;
  elements.textStrokeColor.value = normalizedStyle.strokeColor;
  elements.textStrokeWidth.value = normalizedStyle.strokeWidth;
  elements.textShadowEnabled.checked = normalizedStyle.shadowEnabled;
  elements.textShadowColor.value = normalizedStyle.shadowColor;
  elements.textShadowX.value = normalizedStyle.shadowX;
  elements.textShadowY.value = normalizedStyle.shadowY;
  elements.textShadowBlur.value = normalizedStyle.shadowBlur;
}

function resetTextEditorValues() {
  elements.textComponentName.value = `文字控件 ${fontComponentLibrary.list().length + 1}`;
  elements.textComponentContent.value = '示例文字';
  elements.textFontFamily.value = 'Microsoft YaHei';
  elements.textFontSize.value = 36;
  elements.textFontWeight.value = '700';
  elements.textFontItalic.checked = false;
  elements.textAlign.value = 'center';
  elements.textVerticalAlign.value = 'center';
  elements.textColor.value = '#ffffff';
  elements.textStrokeEnabled.checked = false;
  elements.textStrokeColor.value = '#111827';
  elements.textStrokeWidth.value = 2;
  elements.textShadowEnabled.checked = false;
  elements.textShadowColor.value = '#000000';
  elements.textShadowX.value = 2;
  elements.textShadowY.value = 2;
  elements.textShadowBlur.value = 0;
}

// 新建与编辑共用同一文字制作器；只在确认保存后写回左侧资源模板。
function openTextEditorDialog(componentId = null) {
  const component = componentId ? fontComponentLibrary.get(componentId) : null;
  if (componentId && !component) return;
  editingFontComponentId = component?.id ?? null;
  if (component) setTextEditorValues(component);
  else resetTextEditorValues();
  elements.textEditorTitle.textContent = component ? '编辑字体控件' : '新建字体控件';
  elements.createFontComponent.textContent = component ? '保存修改' : '创建字体控件';
  elements.createFontComponent.disabled = false;
  renderButtonTextFormatFollowActions();
  textComponentPreview.render();
  if (!elements.textEditorDialog.open) elements.textEditorDialog.showModal();
}

function createFontComponentFromEditor() {
  const definition = currentFontComponentDefinition();
  if (hasReservedSearchCharacter(definition.name)) {
    showProjectFileMessage(reservedSearchCharacterMessage);
    return null;
  }
  // 从按钮状态卡进入时，直接写入当前按钮草稿；绝不创建或引用左侧“文字”资源。
  if (activeButtonTextState && activeButtonDraft) {
    const text = buttonComponentLibrary.setDraftText(activeButtonDraft, activeButtonTextState, definition);
    if (!text) return null;
    const state = activeButtonTextState;
    activeButtonTextState = null;
    elements.textEditorDialog.close();
    renderButtonDraftState(state);
    elements.buttonComponentMessage.textContent = state === 'default' ? '默认状态文字已就绪。' : '';
    elements.createButtonComponent.disabled = !activeButtonDraft.images.default && !activeButtonDraft.texts.default;
    return text;
  }
  const historyBefore = captureProjectHistorySnapshot();
  const component = editingFontComponentId
    ? fontComponentLibrary.update(editingFontComponentId, definition)
    : fontComponentLibrary.add(definition);
  if (!component) return null;
  editingFontComponentId = null;
  elements.textEditorDialog.close();
  if (activeResourceFolder === 'text') renderTextFolder();
  recordProjectHistoryFromSnapshot(historyBefore);
  return component;
}

function requestDeleteFontComponent(componentId) {
  const component = fontComponentLibrary.get(componentId);
  if (!component) return;
  pendingButtonDeleteId = null;
  pendingFontDeleteId = component.id;
  elements.buttonDeleteTitle.textContent = '删除字体控件？';
  elements.buttonDeleteMessage.textContent = `确定删除“${component.name}”吗？删除后将无法继续编辑此字体控件。画布中已拖入的文字节点会保留自己的独立配置。`;
  if (!elements.buttonDeleteDialog.open) elements.buttonDeleteDialog.showModal();
}

function renderImageFolder() {
  activeResourceFolder = 'images';
  setResourceBindingVisibility(true);
  renderAssetTitle('images');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = `
    ${boundResources ? `
      <button class="asset-item resource-folder" data-open-native-folder type="button">
        <span class="asset-thumb component-image">▰</span><span><b>原生贴图</b><small>已加载 · 点击浏览图片</small></span>
      </button>` : ''}
    <button class="asset-item resource-folder" data-open-custom-folder type="button">
      <span class="asset-thumb component-custom">▰</span><span><b>自定义贴图</b><small>${customAssetLibrary.assets.length} 个贴图</small></span>
    </button>
    <button class="asset-item resource-folder" data-open-shape-folder type="button">
      <span class="asset-thumb component-shape">◇</span><span><b>形状贴图</b><small>${shapeAssetLibrary.list().length} 个形状</small></span>
    </button>
  `;
}

function renderResourceRoot() {
  activeResourceFolder = 'root';
  setResourceBindingVisibility(false);
  renderAssetTitle('root');
  elements.assetList.classList.remove('icon-view');
  elements.assetList.innerHTML = `
    <button class="asset-item resource-folder" data-open-image-folder type="button">
      <span class="asset-thumb component-image">▰</span><span><b>贴图</b><small>${boundResources ? '原生贴图已加载' : '原生贴图未绑定'} · ${customAssetLibrary.assets.length} 个自定义贴图 · ${shapeAssetLibrary.list().length} 个形状</small></span>
    </button>
    <button class="asset-item resource-component" data-open-button-folder type="button" aria-label="按钮组件">
      <span class="asset-thumb component-button">▣</span><span><b>按钮</b><small>${buttonComponentLibrary.list().length} 个控件</small></span>
    </button>
    <button class="asset-item resource-component" data-open-text-folder type="button" aria-label="文字组件">
      <span class="asset-thumb component-font">T</span><span><b>文字</b><small>${fontComponentLibrary.list().length} 个控件</small></span>
    </button>
  `;
}

// [DIY停用-v1.4.9 原生下拉与独立 ⋯ 管理菜单] 原 UI 已被合并面板替代，以下保留原实现以便回溯。
// // [DIY新增-Scenes 选择器渲染] 顶部下拉框只展示场景名称和“新建场景”入口。
// function renderSceneSelector() {
//   if (!elements.sceneSelect) return;
//   const activeScene = sceneManager.getActiveScene();
//   const options = sceneManager.getScenes().map((scene) => {
//     const option = document.createElement('option');
//     option.value = scene.id;
//     option.textContent = scene.name;
//     return option;
//   });
//   const createOption = document.createElement('option');
//   createOption.value = '__new_scene__';
//   createOption.textContent = '＋ 新建场景…';
//   options.push(createOption);
//   // [DIY新增-下拉框逐场景重命名] 原生 select 不能内嵌按钮，使用独立选项直接打开对应场景的重命名弹窗。
//   const renameGroup = document.createElement('optgroup');
//   renameGroup.label = '重命名场景';
//   sceneManager.getScenes().forEach((scene) => {
//     const renameOption = document.createElement('option');
//     renameOption.value = `__rename_scene__:${scene.id}`;
//     renameOption.textContent = `✎ 重命名：${scene.name}`;
//     renameGroup.append(renameOption);
//   });
//   elements.sceneSelect.replaceChildren(...options, renameGroup);
//   elements.sceneSelect.value = activeScene?.id ?? '';
//   // [DIY修正-场景管理菜单刷新] 场景切换、新增或改名后同步所有场景的重命名入口。
//   renderSceneManagementMenu();
// }
//
// // [DIY修正-场景管理菜单渲染] 无内置场景例外，所有场景行都提供相同的重命名按钮。
// function renderSceneManagementMenu() {
//   if (!elements.sceneManagementList) return;
//   const rows = sceneManager.getScenes().map((scene) => {
//     const row = document.createElement('div');
//     row.className = 'scene-management-row';
//
//     const name = document.createElement('span');
//     name.className = 'scene-management-name';
//     name.textContent = scene.name;
//     row.append(name);
//
//     // [DIY停用-初始场景专属标记] 旧逻辑仅为 Page01 显示“内置”，造成菜单无编辑入口。
//     /*
//     if (scene.isBuiltin) {
//       const marker = document.createElement('small');
//       marker.className = 'scene-management-builtin';
//       marker.textContent = '内置';
//       row.append(marker);
//     } else {
//     */
//     // [DIY修正-所有场景重命名入口] 默认 Page01 与后续场景均可从菜单重命名。
//     const rename = document.createElement('button');
//     rename.type = 'button';
//     rename.className = 'scene-management-rename';
//     rename.dataset.renameScene = scene.id;
//     rename.textContent = '重命名';
//     rename.setAttribute('aria-label', `重命名场景 ${scene.name}`);
//     row.append(rename);
//     // [DIY停用-旧分支闭合] 原 else 分支不再使用，保留结束括号便于回溯。
//     // }
//     return row;
//   });
//   elements.sceneManagementList.replaceChildren(...rows);
// }
//

// [DIY调整-合并场景下拉标题] 触发器只显示当前场景名称；场景列表和管理按钮位于同一浮层。
function renderSceneSelector() {
  if (!elements.sceneSelect) return;
  elements.sceneSelect.textContent = sceneManager.getActiveScene()?.name ?? '未选择场景';
  renderSceneManagementMenu();
}

// [DIY新增-场景分页与行内管理] 每页至多五项，选择、重命名和默认场景按钮互不触发对方。
function renderSceneManagementMenu() {
  if (!elements.sceneManagementList) return;
  const page = sceneManager.getScenePage(scenePageIndex);
  scenePageIndex = page.pageIndex;
  const rows = page.scenes.map((scene) => {
    const row = document.createElement('div');
    row.className = `scene-management-row${scene.active ? ' is-active' : ''}`;

    // [DIY新增-点击场景名切换] 沿用 switchActiveScene，不接管节点、图层或快捷键逻辑。
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'scene-management-name';
    name.dataset.switchScene = scene.id;
    name.textContent = scene.name;
    name.title = `切换到场景 ${scene.name}`;
    name.setAttribute('aria-current', scene.active ? 'true' : 'false');
    row.append(name);

    // [DIY修正-全场景重命名] 初始 Page01 与后建场景都可重命名。
    const rename = document.createElement('button');
    rename.type = 'button';
    rename.className = 'scene-management-rename';
    rename.dataset.renameScene = scene.id;
    rename.textContent = '重命名';
    rename.setAttribute('aria-label', `重命名场景 ${scene.name}`);
    row.append(rename);

    // [DIY新增-唯一默认场景操作] 当前默认场景以禁用按钮明确展示，其他场景可点击设置为默认。
    const makeDefault = document.createElement('button');
    makeDefault.type = 'button';
    makeDefault.className = `scene-management-default${scene.isDefault ? ' is-default' : ''}`;
    makeDefault.dataset.setDefaultScene = scene.id;
    makeDefault.textContent = scene.isDefault ? '默认场景' : '设置默认';
    makeDefault.disabled = scene.isDefault;
    makeDefault.title = scene.isDefault ? '当前默认场景' : `将 ${scene.name} 设为默认场景`;
    row.append(makeDefault);

    // [DIY新增-场景行删除按钮] 每个场景行显示独立删除入口；仅剩一个场景时禁用并给出明确提示。
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'scene-management-delete';
    remove.dataset.deleteScene = scene.id;
    remove.textContent = '删除';
    remove.disabled = page.total <= 1;
    remove.title = remove.disabled ? '至少保留一个场景' : `删除场景 ${scene.name}`;
    remove.setAttribute('aria-label', remove.disabled ? '至少保留一个场景' : `删除场景 ${scene.name}`);
    row.append(remove);
    return row;
  });
  elements.sceneManagementList.replaceChildren(...rows);

  // [DIY新增-固定每页五项] 由场景状态模块返回安全页码和总页数，最前/最后页禁用无效按钮。
  elements.scenePageIndicator.textContent = `${page.pageNumber} / ${page.pageCount}`;
  elements.scenePagePrev.disabled = page.pageIndex === 0;
  elements.scenePageNext.disabled = page.pageIndex >= page.pageCount - 1;

  // [DIY新增-30 场景上限] 新增入口始终保持在列表分隔线下方，到达上限时不可点击且显示明确提示。
  elements.sceneCreateEntry.disabled = !page.canAddScene;
  elements.sceneCreateEntry.title = page.canAddScene ? '新建单个或批量场景' : '最多 30 个场景';
  elements.sceneLimitNotice.hidden = page.canAddScene;
}

// [DIY修正-场景重命名弹窗打开] 默认 Page01 和其他场景共用弹窗，打开时读取目标名称。
function openSceneRenameDialog(sceneId) {
  const scene = sceneManager.getScenes().find((item) => item.id === String(sceneId));
  // [DIY停用-内置场景拦截] 旧版排除 Page01；现在所有存在的场景都可使用重命名弹窗。
  // if (!scene || scene.isBuiltin || !elements.sceneRenameDialog) return false;
  if (!scene || !elements.sceneRenameDialog) return false;
  renamingSceneId = scene.id;
  // [DIY修复-重命名弹窗] 菜单收起由控制器处理，不再修改已废弃的 details.open。
  elements.sceneRenameName.value = scene.name;
  elements.sceneRenameError.textContent = '';
  elements.sceneRenameError.hidden = true;
  elements.sceneRenameDialog.showModal();
  // [DIY新增-重命名打开校验] 必须确认 modal 的 open 状态，避免仅执行调用而没有成功展开。
  if (elements.sceneRenameDialog.open !== true) return false;
  elements.sceneRenameName.focus();
  elements.sceneRenameName.select();
  return true;
}

// [DIY新增-场景重命名弹窗关闭] 取消或 Escape 不触碰场景名称。
function closeSceneRenameDialog() {
  if (elements.sceneRenameDialog?.open) elements.sceneRenameDialog.close();
  renamingSceneId = null;
}

// [DIY新增-场景重命名提交] 状态模块统一校验；成功后同步下拉框、菜单和当前根图层标题。
function submitSceneRename() {
  const targetSceneId = renamingSceneId;
  const historyBefore = captureProjectHistorySnapshot();
  const result = sceneManager.renameScene(targetSceneId, elements.sceneRenameName.value);
  if (!result.ok) {
    const messages = {
      'scene-not-found': '找不到需要重命名的场景，请重新打开场景管理菜单。',
      // [DIY停用-内置场景错误] 初始场景现已可改名，不再产生此错误。
      // 'builtin-scene': '内置场景 Page01 不允许重命名。',
      'empty-name': '场景名称不能为空。',
      'invalid-name': '名称不合法：仅允许中文、英文、数字、下划线和连字符，且不能包含双引号或控制字符。',
      'duplicate-name': '场景名称已存在，请使用其他名称。',
    };
    elements.sceneRenameError.textContent = messages[result.error] ?? '场景重命名失败。';
    elements.sceneRenameError.hidden = false;
    return false;
  }

  closeSceneRenameDialog();
  renderSceneSelector();
  // [DIY新增-当前场景根图层刷新] 若改名的是当前场景，只重绘图层面板根标签，不重建画布节点。
  if (sceneManager.getActiveScene()?.id === targetSceneId) renderLayerList();
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `重命名场景 ${result.previousName} → ${result.scene.name}` });
  return true;
}

// [DIY新增-Scenes 弹窗状态] 打开弹窗时重置输入和错误状态，批量数量默认 3。
function openSceneCreateDialog() {
  if (!elements.sceneCreateDialog) return;
  elements.sceneCreateName.value = '';
  elements.sceneCreateBatch.checked = false;
  // [DIY新增-场景批量剩余额度] 弹窗内的数量上限跟随 30 场景总额度，不能用单批跨越上限。
  const remainingScenes = Math.max(0, 30 - sceneManager.getScenes().length);
  elements.sceneCreateCount.max = String(remainingScenes);
  elements.sceneCreateCount.value = String(Math.max(1, Math.min(3, remainingScenes)));
  elements.sceneCreateCountField.hidden = true;
  elements.sceneCreateError.hidden = true;
  elements.sceneCreateError.textContent = '';
  elements.sceneCreateDialog.showModal();
  // [DIY新增-新建弹窗打开校验] 不把隐藏/关闭菜单操作延迟到弹窗打开之后。
  if (elements.sceneCreateDialog.open !== true) return false;
  elements.sceneCreateName.focus();
  return true;
}

// [DIY新增-Scenes 弹窗关闭] 关闭后恢复下拉框当前场景，避免停留在“新建场景”伪选项。
function closeSceneCreateDialog() {
  if (elements.sceneCreateDialog?.open) elements.sceneCreateDialog.close();
  renderSceneSelector();
}

// [DIY新增-Scenes 场景切换] 切换状态引用后重绘画布/图层，并通过 selectNode 恢复或清空属性面板。
function switchActiveScene(sceneId) {
  const nextScene = sceneManager.switchScene(sceneId);
  if (!nextScene) {
    renderSceneSelector();
    return false;
  }

  sceneState = nextScene.sceneState;
  layerTreeState = nextScene.layerTreeState;
  activeNodeId = nextScene.activeNodeId && sceneState.nodes.some((node) => node.id === nextScene.activeNodeId)
    ? nextScene.activeNodeId
    : null;

  // [DIY新增-Scenes 切换清理] 丢弃上一场景的临时拖动/缩放/对齐状态，不影响节点本身。
  layerDragState = null;
  editingLayerFolderId = null;
  canvasMove = null;
  fontResize = null;
  clearAlignmentGuides();

  // [DIY新增-切换场景与分页同步] 下次打开下拉框时显示当前活动场景所在的页。
  scenePageIndex = Math.floor(sceneManager.getScenes().findIndex((scene) => scene.id === nextScene.id) / 5);
  renderSceneSelector();
  renderSceneNodes();
  selectNode(activeNodeId);
  return true;
}

// [DIY新增-场景删除后的画布同步] 删除当前场景时接管状态模块选定的相邻场景；删除非当前场景绝不重绘画布或属性。
function deleteSceneFromManager(sceneId) {
  const targetScene = sceneManager.getScenes().find((scene) => scene.id === sceneId);
  if (!targetScene) return false;
  const references = collectSceneDependencyReferences(sceneId);
  const approved = prepareDependencyDeletion({
    kind: 'scene',
    targetId: sceneId,
    title: `场景“${targetScene.name}”`,
    references,
    cleanup: () => removeSceneDependencies(sceneId),
    execute: () => deleteSceneFromManager(sceneId),
  });
  if (!approved) return false;
  const historyBefore = captureProjectHistorySnapshot();
  const result = sceneManager.deleteScene(sceneId);
  if (!result.ok) return false;

  if (result.activeChanged) {
    const nextScene = result.activeScene;
    sceneState = nextScene.sceneState;
    layerTreeState = nextScene.layerTreeState;
    activeNodeId = nextScene.activeNodeId && sceneState.nodes.some((node) => node.id === nextScene.activeNodeId)
      ? nextScene.activeNodeId
      : null;

    // [DIY新增-删除当前场景临时状态清理] 丢弃被删除场景的画布拖动会话和对齐辅助线。
    layerDragState = null;
    editingLayerFolderId = null;
    canvasMove = null;
    fontResize = null;
    clearAlignmentGuides();

    // [DIY新增-删除当前场景分页定位] 切换后的相邻场景保持可见；非当前删除则由分页读取器安全夹取页码。
    const activeIndex = sceneManager.getScenes().findIndex((scene) => scene.id === nextScene.id);
    scenePageIndex = Math.floor(Math.max(0, activeIndex) / 5);
    renderSceneNodes();
    selectNode(activeNodeId);
  }
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `删除场景 ${result.deletedScene.name}` });
  return true;
}

// [DIY新增-Scenes 新建错误提示] 把整批校验失败原因明确显示在弹窗内，不创建部分场景。
function showSceneCreateError(message) {
  elements.sceneCreateError.textContent = message;
  elements.sceneCreateError.hidden = false;
}

// [DIY新增-Scenes 创建提交] 状态模块完成名称/冲突预检；成功后自动切换到第一项新场景。
function submitSceneCreate() {
  const historyBefore = captureProjectHistorySnapshot();
  const result = sceneManager.createScenes({
    name: elements.sceneCreateName.value,
    batch: elements.sceneCreateBatch.checked,
    count: elements.sceneCreateCount.value,
  });
  if (!result.ok) {
    if (result.error === 'empty-name') {
      showSceneCreateError('场景名称不能为空。');
    } else if (result.error === 'invalid-count') {
      showSceneCreateError('批量新增数量必须是有效的正整数。');
    } else if (result.error === 'scene-limit') {
      showSceneCreateError('最多 30 个场景；本次新增数量超过上限，整批未创建。');
    } else {
      const validationMessages = [];
      if (result.invalidNames.length) {
        validationMessages.push(`名称不合法：${result.invalidNames.join('、')}。仅允许中文、英文、数字、下划线和连字符，且不能包含双引号或控制字符`);
      }
      if (result.duplicateNames.length) {
        validationMessages.push(`名称已存在：${result.duplicateNames.join('、')}`);
      }
      showSceneCreateError(`${validationMessages.join('；')}。本次未创建任何场景。`);
    }
    return false;
  }

  closeSceneCreateDialog();
  switchActiveScene(result.activeScene.id);
  const createdCount = result.scenes.length;
  const historyLabel = createdCount > 1
    ? `批量新增场景 ${createdCount} 个`
    : `新增场景 ${result.scenes[0]?.name || ''}`.trim();
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel });
  return true;
}

// [DIY停用-v1.4.9 原生 select change/管理菜单委托] 统一交由合并后的图层菜单行内操作执行，旧代码保留。
// // [DIY新增-Scenes 事件绑定] 选择器、批量开关和弹窗按钮只操作 sceneManager，不接管画布选择逻辑。
// function attachSceneManagerEvents() {
//   elements.sceneSelect?.addEventListener('change', () => {
//     // [DIY新增-下拉框重命名动作] 每个场景对应一项，操作后恢复当前场景选中状态。
//     if (elements.sceneSelect.value.startsWith('__rename_scene__:')) {
//       const sceneId = elements.sceneSelect.value.slice('__rename_scene__:'.length);
//       renderSceneSelector();
//       openSceneRenameDialog(sceneId);
//       return;
//     }
//     if (elements.sceneSelect.value === '__new_scene__') {
//       renderSceneSelector();
//       openSceneCreateDialog();
//       return;
//     }
//     switchActiveScene(elements.sceneSelect.value);
//   });
//
//   // [DIY新增-场景管理菜单事件] 使用事件委托打开对应场景的重命名弹窗。
//   elements.sceneManagementList?.addEventListener('click', (event) => {
//     const renameButton = event.target.closest('[data-rename-scene]');
//     if (renameButton) openSceneRenameDialog(renameButton.dataset.renameScene);
//   });

// [DIY修复-Scenes 独立菜单绑定] 仅注入应用回调；pointerdown/click/关闭/翻页都在场景菜单模块执行。
function attachSceneManagerEvents() {
  // [DIY新增-Scenes 专用菜单控制器] 事件不会穿透到 document 上的画布/资源/选中逻辑。
  sceneMenuController = createSceneMenuController({
    document,
    root: elements.sceneDropdown,
    trigger: elements.sceneMenuTrigger,
    panel: elements.sceneMenuPanel,
    sceneList: elements.sceneManagementList,
    prevButton: elements.scenePagePrev,
    nextButton: elements.scenePageNext,
    createButton: elements.sceneCreateEntry,
    createDialog: elements.sceneCreateDialog,
    renameDialog: elements.sceneRenameDialog,
    switchScene: (sceneId) => switchActiveScene(sceneId),
    renameScene: (sceneId) => openSceneRenameDialog(sceneId),
    createScene: () => openSceneCreateDialog(),
    setDefaultScene: (sceneId) => {
      const historyBefore = captureProjectHistorySnapshot();
      const result = sceneManager.setDefaultScene(sceneId);
      if (result.ok) {
        renderSceneSelector();
        recordProjectHistoryFromSnapshot(historyBefore);
      }
      return result.ok;
    },
    // [DIY新增-场景删除 UI 回调] 状态模块决定保留场景和默认场景；此处只同步必要的活动画布状态。
    deleteScene: (sceneId) => deleteSceneFromManager(sceneId),
    changePage: (delta) => {
      scenePageIndex += delta;
      renderSceneManagementMenu();
    },
    // [DIY调整-场景菜单刷新入口] 删除后同时刷新顶部名称与列表，并由分页读取器修正空页。
    refreshMenu: renderSceneSelector,
    onOpen: () => {
      elements.gridMenu.removeAttribute('open');
      elements.snapMenu.removeAttribute('open');
    },
  });
  sceneMenuController.bind();

  // [DIY新增-场景重命名事件] 表单、取消、关闭和校验提示独立于新建场景事件。
  elements.sceneRenameForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitSceneRename();
  });
  elements.sceneRenameName?.addEventListener('input', () => {
    elements.sceneRenameError.hidden = true;
  });
  elements.confirmSceneRename?.addEventListener('click', submitSceneRename);
  elements.closeSceneRename?.addEventListener('click', closeSceneRenameDialog);
  elements.cancelSceneRename?.addEventListener('click', closeSceneRenameDialog);
  elements.sceneRenameDialog?.addEventListener('close', () => {
    renamingSceneId = null;
  });

  elements.sceneCreateBatch?.addEventListener('change', () => {
    elements.sceneCreateCountField.hidden = !elements.sceneCreateBatch.checked;
    elements.sceneCreateError.hidden = true;
  });
  elements.sceneCreateName?.addEventListener('input', () => {
    elements.sceneCreateError.hidden = true;
  });
  elements.sceneCreateCount?.addEventListener('input', () => {
    elements.sceneCreateError.hidden = true;
  });
  elements.sceneCreateForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitSceneCreate();
  });
  elements.confirmSceneCreate?.addEventListener('click', submitSceneCreate);
  elements.closeSceneCreate?.addEventListener('click', closeSceneCreateDialog);
  elements.cancelSceneCreate?.addEventListener('click', closeSceneCreateDialog);
}

// [DIY新增-图层扁平顺序同步] 文件夹不进入 Scene；扁平节点 ID 顺序是画布 z-index 的唯一输入。
function syncSceneNodeOrderFromLayerTree() {
  layerTreeState.syncNodes(sceneState.nodes);
  const nodeById = new Map(sceneState.nodes.map((node) => [String(node.id), node]));
  const orderedNodes = layerTreeState.getFlattenedNodeIds()
    .map((nodeId) => nodeById.get(String(nodeId)))
    .filter(Boolean);
  if (orderedNodes.length === sceneState.nodes.length) {
    sceneState.nodes.splice(0, sceneState.nodes.length, ...orderedNodes);
  }
}

function renderSceneNodes() {
  syncSceneNodeOrderFromLayerTree();
  elements.sceneCards.innerHTML = sceneState.nodes.map((node) => `
    <button class="scene-card ${node.type === '图片' ? 'scene-image-node' : ''} ${isShapeNode(node) ? 'scene-shape-node' : ''} ${node.type === '按钮' ? 'scene-button-node' : ''} ${node.type === '文字' ? 'scene-font-node' : ''} ${node.locked ? 'is-locked' : ''} ${isNodeVisibleInEditor(node) ? '' : 'is-condition-false'}" type="button" aria-label="${node.name}${node.locked ? '（已锁定）' : ''}${isNodeVisibleInEditor(node) ? '' : '（不可见）'}" data-node-id="${node.id}" style="z-index:${sceneState.getLayerIndex(node.id) + 1};left:${node.x / 8}%;top:${node.y / 6}%;width:${getNodeDisplaySize(node).width / 8}%;height:${getNodeDisplaySize(node).height / 6}%">
      ${isNodeVisibleInEditor(node) ? renderNodeArtwork(node) : ''}
    </button>
  `).join('');
  // 按钮本体在主画布中会随画布比例缩放，子贴图也必须基于同一按钮坐标系换算。
  syncSceneButtonChildGeometry();
  syncFontNodeTextLayout();
  syncFontResizeHandles();
  renderLayerList();
}

// 字体的显示矩形直接对应 Scene 节点已有的 width/height；后续导出无需增加 JSON 字段。
function syncFontResizeHandles() {
  elements.sceneCards.querySelectorAll('[data-font-resize-handle], [data-shape-resize-handle]').forEach((handle) => handle.remove());
  const node = activeNodeId ? getNode(activeNodeId) : null;
  const isShape = isShapeNode(node);
  if (!node || (node.type !== '文字' && !isShape)) return;

  const card = elements.sceneCards.querySelector(`[data-node-id="${node.id}"]`);
  if (!card) return;
  card.classList.add('is-selected');
  const directions = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  const handleAttribute = isShape ? 'data-shape-resize-handle' : 'data-font-resize-handle';
  card.insertAdjacentHTML('beforeend', directions.map((direction) => (
    `<i class="font-resize-handle" ${handleAttribute}="${direction}" aria-hidden="true"></i>`
  )).join(''));
}

// [DIY停用-图层列表旧版] 保留原先单层列表渲染方式；当前改为文件夹与图层树形视觉结构。
/*
function renderLayerList() {
  elements.layerList.innerHTML = [...sceneState.nodes].sort((a, b) => b.drawOrder - a.drawOrder).map((node) => `
    <button class="layer-row" type="button" data-node-id="${node.id}"><span>${node.type === '图片' ? '▧' : (node.type === '文字' ? 'T' : '▣')}</span>${node.name}<small>${node.type}</small></button>
  `).join('');
}

*/

// [DIY新增-图层面板树形渲染] 图层 UI 只负责读取树快照；文件夹不创建画布节点或运行时控件。
function renderLayerList() {
  const treeSnapshot = layerTreeState.getTree();
  const nodesById = new Map(sceneState.nodes.map((node) => [String(node.id), node]));
  const flattenedIds = layerTreeState.getFlattenedNodeIds();
  const layerIndexById = new Map(flattenedIds.map((id, index) => [String(id), index]));
  const tree = document.createElement('div');
  tree.className = 'layer-tree';

  // [DIY新增-图层根容器] Scene 根行是拖回根图层的放置目标，不参与节点选择或画布绘制。
  const rootRow = document.createElement('div');
  rootRow.className = 'layer-folder-row layer-root-row';
  rootRow.dataset.layerEntryId = layerTreeState.rootId;
  rootRow.dataset.layerEntryKind = 'root';
  rootRow.dataset.layerDropTarget = 'root';
  rootRow.title = '拖动节点或文件夹到这里可移回 Scene 根层';
  const rootChevron = document.createElement('span');
  rootChevron.className = 'layer-folder-chevron';
  rootChevron.textContent = '⌄';
  const rootIcon = document.createElement('span');
  rootIcon.className = 'layer-folder-icon';
  rootIcon.textContent = '📁';
  const rootName = document.createElement('b');
  rootName.textContent = treeSnapshot.name;
  const rootCount = document.createElement('small');
  rootCount.textContent = `${flattenedIds.length} 个图层`;
  rootRow.append(rootChevron, rootIcon, rootName, rootCount);
  tree.append(rootRow);

  // [DIY新增-图层树递归渲染] 子项在模型中按底层到顶层存储，面板反向显示为顶层到低层。
  function appendEntries(parentEntry, container, depth = 0) {
    const visualEntries = [...parentEntry.children].reverse();
    if (!visualEntries.length) {
      const empty = document.createElement('div');
      empty.className = 'layer-tree-empty';
      empty.textContent = depth === 0 ? '此场景中暂无图层' : '此文件夹中暂无图层';
      container.append(empty);
      return;
    }

    visualEntries.forEach((entry) => {
      if (entry.kind === 'folder') {
        const row = document.createElement('div');
        row.className = 'layer-folder-row layer-entry-folder';
        row.draggable = true;
        row.dataset.layerEntryId = entry.id;
        row.dataset.layerEntryKind = 'folder';
        row.dataset.layerFolderId = entry.id;
        row.title = '拖动可调整文件夹顺序；拖入其他文件夹可嵌套整理';
        row.setAttribute('aria-label', `${entry.name}文件夹，${layerTreeState.countNodes(entry.children)} 个节点`);

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'layer-folder-toggle';
        toggle.dataset.layerFolderToggle = entry.id;
        toggle.textContent = entry.expanded ? '⌄' : '›';
        toggle.title = entry.expanded ? '折叠文件夹' : '展开文件夹';
        toggle.setAttribute('aria-label', toggle.title);
        toggle.setAttribute('aria-expanded', String(entry.expanded));

        const icon = document.createElement('span');
        icon.className = 'layer-folder-icon';
        icon.textContent = entry.expanded ? '📂' : '📁';

        const nameSlot = document.createElement('span');
        nameSlot.className = 'layer-folder-name-slot';
        if (editingLayerFolderId === entry.id) {
          const input = document.createElement('input');
          input.type = 'text';
          input.className = 'layer-folder-name-input';
          input.value = entry.name;
          input.maxLength = 80;
          input.dataset.layerFolderNameInput = entry.id;
          input.setAttribute('aria-label', '文件夹名称');
          input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitLayerFolderRename(entry.id, input.value);
            } else if (event.key === 'Escape') {
              event.preventDefault();
              editingLayerFolderId = null;
              renderLayerList();
            }
          });
          input.addEventListener('blur', () => {
            if (editingLayerFolderId === entry.id) commitLayerFolderRename(entry.id, input.value);
          });
          nameSlot.append(input);
        } else {
          const name = document.createElement('b');
          name.className = 'layer-folder-name';
          name.textContent = entry.name;
          nameSlot.append(name);
        }

        const count = document.createElement('small');
        count.className = 'layer-folder-count';
        count.textContent = `${layerTreeState.countNodes(entry.children)} 项`;

        const actions = document.createElement('span');
        actions.className = 'layer-folder-actions';
        const rename = document.createElement('button');
        rename.type = 'button';
        rename.className = 'layer-folder-action';
        rename.dataset.layerFolderRename = entry.id;
        rename.textContent = '✎';
        rename.title = '重命名文件夹';
        rename.setAttribute('aria-label', '重命名文件夹');
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'layer-folder-action is-delete';
        remove.dataset.layerFolderDelete = entry.id;
        remove.textContent = '×';
        remove.title = '删除文件夹（保留内部节点）';
        remove.setAttribute('aria-label', '删除文件夹');
        actions.append(rename, remove);

        row.append(toggle, icon, nameSlot, count, actions);
        container.append(row);

        if (entry.expanded) {
          const children = document.createElement('div');
          children.className = `layer-tree-children${depth ? ' is-nested' : ''}`;
          children.dataset.layerFolderChildren = entry.id;
          appendEntries(entry, children, depth + 1);
          container.append(children);
        }
        return;
      }

      const node = nodesById.get(String(entry.id));
      if (!node) return;
      const layerIndex = layerIndexById.get(String(node.id)) ?? -1;
      const row = document.createElement('div');
      row.className = `layer-row layer-entry-node${node.id === activeNodeId ? ' is-selected' : ''}${node.locked ? ' is-locked' : ''}${isNodeVisibleInEditor(node) ? '' : ' is-condition-false'}`;
      row.draggable = true;
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.dataset.nodeId = node.id;
      row.dataset.layerEntryId = node.id;
      row.dataset.layerEntryKind = 'node';
      row.dataset.layerIndex = String(layerIndex);
      row.setAttribute('aria-pressed', String(node.id === activeNodeId));
      row.setAttribute('aria-label', `${node.name}，${node.type}图层，Z-index ${layerIndex + 1}${node.locked ? '，已锁定（仍可从图层选中）' : ''}`);
      row.title = `拖动调整图层；Z-index ${layerIndex + 1}${node.locked ? ' · 已锁定（仍可从图层选中）' : ''}`;

      const indent = document.createElement('span');
      indent.className = 'layer-row-indent';
      const thumbnail = document.createElement('span');
      thumbnail.className = 'layer-thumbnail';
      const previewUrl = node.previewUrl || node.framePreviewUrl || getButtonNodeImage(node)?.objectUrl || '';
      if (previewUrl) {
        const image = document.createElement('img');
        image.src = previewUrl;
        image.alt = '';
        image.draggable = false;
        thumbnail.append(image);
      } else {
        thumbnail.textContent = node.type === '图片' ? '▧' : (node.type === '文字' ? 'T' : (node.type === '按钮' ? '▣' : '◇'));
      }
      const name = document.createElement('span');
      name.className = 'layer-row-name';
      name.textContent = node.name;
      const type = document.createElement('small');
      type.className = 'layer-row-type';
      type.textContent = `${node.type} · Z${layerIndex + 1}`;
      // [DIY新增-图层锁定开关] 图层行末尾专用于控制节点锁定；锁定只拦截画布选中，不影响图层定位、排序或渲染。
      const lockToggle = document.createElement('button');
      lockToggle.type = 'button';
      lockToggle.className = `layer-row-lock-toggle${node.locked ? ' is-locked' : ''}`;
      lockToggle.dataset.layerNodeLockToggle = node.id;
      lockToggle.draggable = false;
      lockToggle.textContent = node.locked ? '🔒' : '🔓';
      lockToggle.title = node.locked ? '解除节点锁定' : '锁定节点';
      lockToggle.setAttribute('aria-label', lockToggle.title);
      lockToggle.setAttribute('aria-pressed', String(Boolean(node.locked)));
      row.append(indent, thumbnail, name, type, lockToggle);
      container.append(row);
    });
  }

  // [DIY新增-图层根列表] 根层与所有展开的文件夹使用同一递归渲染器。
  const rootChildren = document.createElement('div');
  rootChildren.className = 'layer-tree-children layer-root-children';
  appendEntries(treeSnapshot, rootChildren, 0);
  tree.append(rootChildren);
  elements.layerList.replaceChildren(tree);

  // [DIY新增-文件夹重命名聚焦] 行内编辑不弹出复杂对话框。
  const renameInput = elements.layerList.querySelector('[data-layer-folder-name-input]');
  if (renameInput) {
    renameInput.focus();
    renameInput.select();
  }
}

// [DIY新增-文件夹重命名提交] 输入完成后只更新图层树文件夹名称并刷新面板。
function findLayerTreeEntryName(entryId, entries = layerTreeState.getTree().children) {
  for (const entry of entries || []) {
    if (entry.id === entryId) return entry.name || '';
    if (entry.kind === 'folder') {
      const nestedName = findLayerTreeEntryName(entryId, entry.children);
      if (nestedName) return nestedName;
    }
  }
  return '';
}

function commitLayerFolderRename(folderId, name) {
  if (editingLayerFolderId !== folderId) return false;
  const historyBefore = captureProjectHistorySnapshot();
  const previousName = findLayerTreeEntryName(folderId);
  const renamed = layerTreeState.renameFolder(folderId, name);
  editingLayerFolderId = null;
  renderLayerList();
  if (renamed) {
    const nextName = String(name ?? '').trim();
    recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `重命名文件夹 ${previousName || '未命名'} → ${nextName}` });
  }
  return Boolean(renamed);
}

// [DIY新增-图层放置提示清理] 只清除目标提示，拖动源在无效目标上仍保持拖动状态。
function clearLayerDropHints() {
  elements.layerList.querySelectorAll('.is-drop-before, .is-drop-after, .is-drop-inside').forEach((entry) => {
    entry.classList.remove('is-drop-before', 'is-drop-after', 'is-drop-inside');
  });
}

// [DIY新增-图层拖放状态清理] 拖放结束后同时清除拖动源和放置提示。
function clearLayerDragFeedback() {
  elements.layerList.querySelectorAll('.is-dragging').forEach((entry) => entry.classList.remove('is-dragging'));
  clearLayerDropHints();
}

// [DIY新增-图层拖放位置判定] 文件夹中间区域表示放入文件夹，上下边缘表示同级排序。
function getLayerDropPosition(event, target) {
  if (target.dataset.layerEntryKind === 'root') return 'inside';
  const rect = target.getBoundingClientRect();
  const ratio = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.5;
  if (target.dataset.layerEntryKind === 'folder' && ratio >= 0.25 && ratio <= 0.75) return 'inside';
  return ratio < 0.5 ? 'before' : 'after';
}

// [DIY新增-图层拖放事件] 拖放事件只调用 layerTreeState，再由 renderSceneNodes 同步扁平 z-index。
function attachLayerTreeEvents() {
  if (!elements.layerList) return;

  // [DIY新增-新建图层文件夹事件] 新文件夹只加入图层树，不会生成画布节点。
  elements.addLayerFolder?.addEventListener('click', () => {
    const historyBefore = captureProjectHistorySnapshot();
    const folder = layerTreeState.createFolder();
    renderLayerList();
    if (folder) recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `新增文件夹 ${folder.name}` });
  });

  elements.layerList.addEventListener('dragstart', (event) => {
    const row = event.target.closest('[data-layer-entry-id][draggable="true"]');
    if (!row || !row.dataset.layerEntryKind || row.dataset.layerEntryKind === 'root') return;
    layerDragState = { id: row.dataset.layerEntryId, kind: row.dataset.layerEntryKind };
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', layerDragState.id);
    row.classList.add('is-dragging');
  });

  elements.layerList.addEventListener('dragover', (event) => {
    if (!layerDragState) return;
    const target = event.target.closest('[data-layer-entry-id]');
    if (!target) return;
    const position = getLayerDropPosition(event, target);
    if (!layerTreeState.canMoveEntry(layerDragState.id, target.dataset.layerEntryId, position)) {
      clearLayerDropHints();
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    elements.layerList.querySelectorAll('.is-drop-before, .is-drop-after, .is-drop-inside').forEach((entry) => {
      entry.classList.remove('is-drop-before', 'is-drop-after', 'is-drop-inside');
    });
    target.classList.add(`is-drop-${position}`);
  });

  elements.layerList.addEventListener('dragleave', (event) => {
    const target = event.target.closest('[data-layer-entry-id]');
    if (target && !target.contains(event.relatedTarget)) {
      target.classList.remove('is-drop-before', 'is-drop-after', 'is-drop-inside');
    }
  });

  elements.layerList.addEventListener('drop', (event) => {
    if (!layerDragState) return;
    const target = event.target.closest('[data-layer-entry-id]');
    if (!target) return;
    const draggedId = layerDragState.id;
    const draggedKind = layerDragState.kind;
    const position = getLayerDropPosition(event, target);
    const historyBefore = captureProjectHistorySnapshot();
    event.preventDefault();
    const changed = layerTreeState.moveEntry(draggedId, target.dataset.layerEntryId, position);
    layerDragState = null;
    clearLayerDragFeedback();
    if (!changed) return;

    // [DIY新增-拖放后状态同步] 保留原选中节点；renderSceneNodes 根据扁平顺序刷新画布真实 z-index。
    const selectedNodeId = activeNodeId;
    renderSceneNodes();
    if (selectedNodeId && sceneState.nodes.some((node) => node.id === selectedNodeId)) selectNode(selectedNodeId);
    const movedName = (draggedKind === 'folder' ? findLayerTreeEntryName(draggedId) : getNode(draggedId)?.name) || '未命名';
    const movedSubject = draggedKind === 'folder' ? '文件夹' : '图层';
    recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `调整${movedSubject} ${movedName}` });
  });

  elements.layerList.addEventListener('dragend', () => {
    layerDragState = null;
    clearLayerDragFeedback();
  });
}
function renderCanvasPreferences() {
  elements.sceneFrame.classList.toggle('show-grid', canvasPreferences.gridVisible);
  elements.sceneFrame.classList.toggle('grid-in-front', canvasPreferences.gridInFront);
  elements.sceneFrame.style.setProperty('--scene-grid-x', `${(canvasPreferences.gridSize / 800) * 100}%`);
  elements.sceneFrame.style.setProperty('--scene-grid-y', `${(canvasPreferences.gridSize / 600) * 100}%`);
  elements.sceneFrame.style.setProperty('--scene-grid-opacity', String(canvasPreferences.gridOpacity / 100));
  elements.gridSelect.value = canvasPreferences.gridVisible ? String(canvasPreferences.gridSize) : 'off';
  elements.gridOpacity.value = String(canvasPreferences.gridOpacity);
  elements.gridOpacityValue.value = `${canvasPreferences.gridOpacity}%`;
  elements.gridOpacityValue.textContent = `${canvasPreferences.gridOpacity}%`;
  elements.gridInFront.checked = canvasPreferences.gridInFront;
  elements.snapGridEnabled.checked = canvasPreferences.gridSnapSelected;
  elements.snapControlsEnabled.checked = canvasPreferences.controlSnapSelected;
}

function getButtonNodeImage(node, interaction = 'default') {
  if (node?.type !== '按钮') return null;
  const component = node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
  if (!component) return null;
  const state = isButtonNodeDisabledInEditor(node) ? 'disabled' : interaction;
  return component.images[state] ?? component.images.default ?? null;
}

function getButtonNodeText(node, interaction = 'default') {
  const component = getButtonNodeComponent(node);
  if (!component) return null;
  const state = isButtonNodeDisabledInEditor(node) ? 'disabled' : interaction;
  return component.texts?.[state] ?? component.texts?.default ?? null;
}

function getButtonNodeComponent(node) {
  if (node?.type !== '按钮') return null;
  return node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
}

// 按钮节点在画布上按控件内部图层合成：主贴图与所有可见子贴图都保留。
function renderButtonNodeArtwork(node) {
  const component = getButtonNodeComponent(node);
  const mainImage = getButtonNodeImage(node);
  const mainText = getButtonNodeText(node);
  if (!component || (!mainImage && !mainText)) return '<span class="ddimage-unavailable">按钮控件<small>默认状态内容不可用</small></span>';

  // baseWidth/baseHeight 是按钮控件首次拖入时的原始尺寸。旧节点没有此数据时，
  // 节点当前尺寸正好就是当时默认贴图尺寸，可作为兼容回退。
  const baseWidth = Math.max(1, Number(component.baseWidth) || Number(node.width) || 1);
  const baseHeight = Math.max(1, Number(component.baseHeight) || Number(node.height) || 1);

  // 先按完整子控件序列插入主节点，再逐层决定是否绘制；否则文字子控件会被过滤掉，
  // 也会令 baseLayerIndex 在主画布与按钮编辑器之间产生偏移。
  const children = Array.isArray(component.children) ? component.children : [];
  const requestedBaseIndex = Number(component.baseLayerIndex);
  const baseIndex = Number.isInteger(requestedBaseIndex)
    ? Math.max(0, Math.min(children.length, requestedBaseIndex))
    : 0;
  const layers = [...children];
  layers.splice(baseIndex, 0, { id: 'button-base', image: mainImage, text: mainText, base: true });
  const layerRenderOrder = getButtonLayerRenderOrder(layers);

  const artwork = layerRenderOrder.map(({ layer, zIndex }) => {
    if (layer.base) {
      const image = layer.image ? `<img class="scene-button-layer scene-button-image" style="z-index:${zIndex}" src="${escapeHtml(layer.image.objectUrl)}" alt="${escapeHtml(node.name)}" />` : '';
      if (!layer.text) return image;
      const textStyle = layer.text.style ?? {};
      const family = String(textStyle.family ?? 'Microsoft YaHei').replace(/["\\]/g, '\\$&');
      return `${image}<span class="scene-button-layer scene-button-state-text" style="z-index:${zIndex + 1};font-family:'${family}';font-size:${Math.max(1, Number(textStyle.size) || 36)}px;font-weight:${escapeHtml(textStyle.weight ?? '700')};font-style:${textStyle.italic ? 'italic' : 'normal'};text-align:${textStyle.align ?? 'center'};color:${escapeHtml(textStyle.color ?? '#ffffff')};text-shadow:${escapeHtml(getFontTextEffects(textStyle))}">${escapeHtml(layer.text.text || '示例文字')}</span>`;
    }
    if (layer.disabledOnly && !isButtonNodeDisabledInEditor(node)) return '';
    const x = Number.isFinite(Number(layer.x)) ? Math.round(Number(layer.x)) : 0;
    const y = Number.isFinite(Number(layer.y)) ? Math.round(Number(layer.y)) : 0;
    const scaleX = Math.max(.01, Number.isFinite(Number(layer.scaleX)) ? Number(layer.scaleX) : 1);
    const scaleY = Math.max(.01, Number.isFinite(Number(layer.scaleY)) ? Number(layer.scaleY) : 1);
    if (layer.type === '贴图' && layer.image?.objectUrl) {
      return `<img class="scene-button-layer scene-button-child-image" data-button-child-scale-x="${scaleX}" data-button-child-scale-y="${scaleY}" style="z-index:${zIndex};left:${(x / baseWidth) * 100}%;top:${(y / baseHeight) * 100}%" src="${escapeHtml(layer.image.objectUrl)}" alt="" />`;
    }
    if (layer.type === '文字' && layer.text) {
      const style = layer.style ?? {};
      const family = String(style.family ?? 'Microsoft YaHei').replace(/["\\]/g, '\\$&');
      const align = ['left', 'center', 'right'].includes(style.align) ? style.align : 'center';
      const verticalAlign = ['start', 'center', 'end'].includes(style.verticalAlign) ? style.verticalAlign : 'center';
      // 子文字的 x/y 是显示矩形左上角，而不是文字的对齐锚点。场景渲染必须与
      // 编辑器共用这个矩形，否则拖入画布后文字会跑出按钮的选框。
      const bounds = getButtonChildTextBounds(layer, baseWidth, baseHeight);
      const width = bounds.width;
      const height = bounds.height;
      const fontSize = Math.max(1, Number(style.size) || 36);
      const fontWeight = String(style.weight ?? '700');
      const textColor = String(style.color ?? '#ffffff');
      return `<span class="scene-button-layer scene-button-child-text" data-button-child-font-size="${fontSize}" style="z-index:${zIndex};left:${(x / baseWidth) * 100}%;top:${(y / baseHeight) * 100}%;width:${(width / baseWidth) * 100}%;height:${(height / baseHeight) * 100}%;font-family:'${family}';font-weight:${escapeHtml(fontWeight)};font-style:${style.italic ? 'italic' : 'normal'};color:${escapeHtml(textColor)};text-shadow:${escapeHtml(getFontTextEffects(style))};text-align:${align};align-content:${verticalAlign};transform:scale(${scaleX}, ${scaleY})">${escapeHtml(layer.text)}</span>`;
    }
    return '';
  }).join('');

  return `<span class="scene-button-composite">${artwork}</span>`;
}

// 场景画布的 CSS 尺寸和图片原始像素并不相同。图片完成加载后，把子贴图的原始尺寸
// 换算为相对按钮本体的百分比，保证拖入画布后的合成效果与按钮编辑器一致。
function syncSceneButtonChildGeometry() {
  elements.sceneCards.querySelectorAll('.scene-button-node').forEach((card) => {
    const node = getNode(card.dataset.nodeId);
    const component = getButtonNodeComponent(node);
    if (!node || !component) return;
    const baseWidth = Math.max(1, Number(component.baseWidth) || Number(node.width) || 1);
    const baseHeight = Math.max(1, Number(component.baseHeight) || Number(node.height) || 1);
    // 合成层始终保持设计逻辑大小，所有图片、字号、描边、阴影统一由外层变换缩放。
    // 不用 getBoundingClientRect 的屏幕像素回写文字或资源尺寸，避免 zoom 重复应用。
    const composite = card.querySelector('.scene-button-composite');
    if (!composite) return;
    composite.style.position = 'absolute';
    composite.style.left = '0';
    composite.style.top = '0';
    composite.style.width = `${baseWidth}px`;
    composite.style.height = `${baseHeight}px`;
    composite.style.transformOrigin = 'top left';
    const display = buttonDisplayScale(
      node.width * elements.sceneFrame.clientWidth / 800,
      node.height * elements.sceneFrame.clientHeight / 600, baseWidth, baseHeight);
    composite.style.transform = `scale(${display.x}, ${display.y})`;
    card.querySelectorAll('.scene-button-child-image').forEach((image) => {
      const applySize = () => {
        if (!image.naturalWidth || !image.naturalHeight) return;
        const scaleX = Math.max(.01, Number(image.dataset.buttonChildScaleX) || 1);
        const scaleY = Math.max(.01, Number(image.dataset.buttonChildScaleY) || 1);
        image.style.width = `${(image.naturalWidth * scaleX / baseWidth) * 100}%`;
        image.style.height = `${(image.naturalHeight * scaleY / baseHeight) * 100}%`;
      };
      if (image.complete) applySize();
      else image.addEventListener('load', applySize, { once: true });
    });
    // 文字同样以按钮的原始 800×600 坐标系保存；按当前按钮画面高度换算字号，
    // 并由 transform 处理用户设置的相对缩放。
    // 停用：const pixelScaleY = card.getBoundingClientRect().height / baseHeight;
    // 旧逻辑只缩放字号，不能同步横向字形/描边/阴影；现在全部交给合成层。
    card.querySelectorAll('.scene-button-child-text').forEach((text) => {
      const originalSize = Math.max(1, Number(text.dataset.buttonChildFontSize) || 36);
      // 停用：text.style.fontSize = `${originalSize * pixelScaleY}px`;
      text.style.fontSize = `${originalSize}px`;
    });
  });
}

function getFontNodeComponent(node) {
  if (node?.type !== '文字') return null;
  return node.fontComponent ?? fontComponentLibrary.get(node.fontComponentId);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

function createFontOutlineShadows(color, width) {
  const radius = Math.max(0, Number(width) || 0);
  if (radius <= 0) return [];

  const steps = Math.max(16, Math.ceil(radius * 12));
  return Array.from({ length: steps }, (_, index) => {
    const angle = (Math.PI * 2 * index) / steps;
    const x = (Math.cos(angle) * radius).toFixed(2);
    const y = (Math.sin(angle) * radius).toFixed(2);
    return `${x}px ${y}px 0 ${color}`;
  });
}

function getFontTextEffects(style) {
  const effects = style.strokeEnabled
    ? createFontOutlineShadows(style.strokeColor, style.strokeWidth)
    : [];
  if (style.shadowEnabled) {
    effects.push(`${style.shadowX}px ${style.shadowY}px ${style.shadowBlur}px ${style.shadowColor}`);
  }
  return effects.join(', ') || 'none';
}

function renderFontNodeArtwork(node) {
  const component = getFontNodeComponent(node);
  if (!component) return '<span class="ddimage-unavailable">字体控件<small>资源不可用</small></span>';
  const { style } = component;
  const family = String(style.family).replace(/["\\]/g, '\\$&');
  return `<span class="scene-font-text${style.verticalAlign === 'start' ? ' is-top' : style.verticalAlign === 'end' ? ' is-bottom' : ''}" style="font-family:'${family}';font-size:${style.size}px;font-weight:${style.weight};font-style:${style.italic ? 'italic' : 'normal'};text-align:${style.align};color:${style.color};-webkit-text-stroke:0 transparent;text-shadow:${getFontTextEffects(style)};">${escapeHtml(component.text)}</span>`;
}

// 原始字号装不下时先扩展自动范围；若用户已手动拉小范围，则保留范围并仅临时缩小画布显示字号。
function syncFontNodeTextLayout() {
  elements.sceneCards.querySelectorAll('.scene-font-node').forEach((card) => {
    const node = getNode(card.dataset.nodeId);
    const component = getFontNodeComponent(node);
    const text = card.querySelector('.scene-font-text');
    if (!node || !component || !text) return;

    if (!manuallyResizedFontNodes.has(node)) {
      const required = measureFontComponent(component);
      const nextWidth = Math.max(node.width, required.width);
      const nextHeight = Math.max(node.height, required.height);
      if (nextWidth !== node.width || nextHeight !== node.height) {
        node.width = nextWidth;
        node.height = nextHeight;
        card.style.width = `${nextWidth / 8}%`;
        card.style.height = `${nextHeight / 6}%`;
      }
    }

    const originalSize = Math.max(1, Number(component.style.size) || 1);
    text.style.fontSize = `${originalSize}px`;
    const fits = () => text.scrollWidth <= text.clientWidth + 1 && text.scrollHeight <= text.clientHeight + 1;
    if (fits()) return;

    // 二分搜索一个可完整显示的字号；只改当前画布 DOM，不会写回字体控件的字号数据。
    let lower = 1;
    let upper = originalSize;
    for (let index = 0; index < 10; index += 1) {
      const middle = (lower + upper) / 2;
      text.style.fontSize = `${middle}px`;
      if (fits()) lower = middle;
      else upper = middle;
    }
    text.style.fontSize = `${Math.max(1, lower).toFixed(2)}px`;
  });
}

function renderNodeArtwork(node) {
  if (node.type === '按钮') {
    return renderButtonNodeArtwork(node);
  }
  if (node.type === '文字') return renderFontNodeArtwork(node);
  if (isShapeNode(node)) {
    const definition = ensureNodeShapeSnapshot(node);
    if (definition && !node.shapePreviewUrl) node.shapePreviewUrl = createShapeNodePreviewSource(definition);
    if (node.shapePreviewUrl) return `<img class="scene-image" src="${node.shapePreviewUrl}" alt="${node.name}" />`;
  }
  if (node.type === '图片' && node.previewUrl) {
    return `<img class="scene-image" src="${node.previewUrl}" alt="${node.name}" />`;
  }
  if (node.framePreviewUrl) {
    return `<img class="scene-ddimage" src="${node.framePreviewUrl}" alt="${node.ddImage}" />`;
  }
  if (node.ddImageStatus) {
    return `<span class="ddimage-unavailable">${node.ddImage}<small>${node.ddImageStatus}</small></span>`;
  }
  return '<span class="card-placeholder" aria-hidden="true"></span>';
}

async function refreshSceneDDImages() {
  if (!boundResources) return;

  await Promise.all(sceneState.nodes.map(async (node) => {
    if (node.type !== '图片') return;
    const catalogEntry = findDDImage(node.ddImage);
    // 形状、自定义贴图由各自的可恢复 URL 管理；这里仅重新解析工程文件中的原生 DDImage。
    if (!catalogEntry) return;
    let preview = null;
    try {
      preview = await loadPreviewForDDImage(catalogEntry, boundResources);
    } catch (error) {
      node.framePreviewUrl = null;
      node.ddImageStatus = `${catalogEntry.address} · ${error?.message || '读取失败'}`;
      return;
    }
    if (node.framePreviewUrl) URL.revokeObjectURL(node.framePreviewUrl);
    if (preview) {
      node.framePreviewUrl = preview.objectUrl;
      node.ddImageStatus = null;
      sceneImageUrls.add(preview.objectUrl);
    } else {
      node.framePreviewUrl = null;
      node.ddImageStatus = catalogEntry ? `${catalogEntry.address} · 未找到文件` : '未找到 DDImage 映射';
    }
  }));
  renderSceneNodes();
}

function setPreviewMessage(message) {
  elements.ddImagePreview.replaceChildren();
  const label = document.createElement('span');
  label.textContent = message;
  elements.ddImagePreview.append(label);
}

async function renderDDImagePreview(node) {
  if (!node) {
    elements.ddImageName.textContent = '未选中节点';
    elements.ddImageInfo.textContent = '';
    setPreviewMessage('请选择或拖入一个图片');
    return;
  }
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  if (node.type === '按钮') {
    const component = node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
    const image = getButtonNodeImage(node);
    elements.ddImageName.textContent = component?.name ?? '未找到按钮控件';
    elements.ddImageInfo.textContent = image ? (isButtonNodeDisabledInEditor(node) ? '按钮控件 · 禁用状态' : '按钮控件 · 默认状态') : '按钮控件资源不可用';
    if (!image) {
      setPreviewMessage('按钮贴图不可用');
      return;
    }
    const previewImage = new Image();
    previewImage.src = image.objectUrl;
    previewImage.alt = component?.name ?? '按钮控件';
    elements.ddImagePreview.replaceChildren(previewImage);
    return;
  }

  if (node.type === '文字') {
    const component = getFontNodeComponent(node);
    renderInspectorFontPreview(component);
    return;
  }

  const customAsset = customAssetLibrary.get(node.ddImage);
  if (customAsset) {
    elements.ddImageName.textContent = customAsset.name;
    elements.ddImageInfo.textContent = '自定义贴图';
    const image = new Image();
    image.src = customAsset.objectUrl;
    image.alt = customAsset.name;
    elements.ddImagePreview.replaceChildren(image);
    return;
  }

  const catalogEntry = findDDImage(node.ddImage)
    ?? ddImageCatalog.find((entry) => entry.address.toLowerCase() === String(node.ddImage).toLowerCase());
  elements.ddImageName.textContent = node.ddImage;
  elements.ddImageInfo.textContent = catalogEntry ? catalogEntry.name : '未找到 DDImage 映射';

  if (!boundResources || !catalogEntry) {
    setPreviewMessage('资源未绑定');
    return;
  }

  setPreviewMessage('读取图片中…');
  const preview = await loadPreviewForDDImage(catalogEntry, boundResources);
  if (!preview || activeNodeId !== node.id) {
    if (preview) URL.revokeObjectURL(preview.objectUrl);
    setPreviewMessage(`${node.ddImage} · 未找到文件`);
    elements.ddImageInfo.textContent = `${catalogEntry.name} · 未找到文件`;
    return;
  }

  previewObjectUrl = preview.objectUrl;
  const image = new Image();
  image.src = preview.objectUrl;
  image.alt = catalogEntry.name;
  elements.ddImagePreview.replaceChildren(image);
  elements.ddImageInfo.textContent = `${catalogEntry.name} · ${preview.resource.folder}/${preview.resource.path}`;
}

// [DIY修复-属性栏来源定位] 所有来自资源库的画布节点都要保留可点击来源；不能只给按钮显示，
// 否则文字、原生/自定义贴图和形状贴图在读取工程后会变成无法回到来源的孤立节点。
function getNodeSourceReference(node) {
  if (!node) return null;
  if (node.type === '按钮') {
    const component = node.buttonComponent ?? buttonComponentLibrary.get(node.componentId);
    return component ? { kind: 'button', label: '来源', name: component.name, id: component.id } : null;
  }
  if (node.type === '文字') {
    const component = getFontNodeComponent(node);
    return component ? { kind: 'text', label: '来源', name: component.name, id: component.id } : null;
  }
  if (node.type !== '图片') return null;
  const shape = shapeAssetLibrary.get(String(node.ddImage));
  if (shape) return { kind: 'shape', label: '来源', name: shape.name, id: shape.id };
  const custom = customAssetLibrary.get(String(node.ddImage));
  if (custom) return { kind: 'custom', label: '来源', name: custom.name, id: custom.id };
  const native = findDDImage(node.ddImage);
  if (native) {
    return {
      kind: 'native',
      label: '来源',
      // 资源列表隐去 IMAGE_ 前缀；属性栏也应沿用同一个可读名称。
      name: native.name.replace(/^IMAGE_/, ''),
      id: native.name,
      detail: native.address,
    };
  }
  return null;
}

function syncButtonNodeProperties(node) {
  const isButton = node?.type === '按钮';
  const reference = getNodeSourceReference(node);
  elements.buttonComponentReferenceField.hidden = !reference;
  elements.disabledConditionField.hidden = !isButton;
  elements.buttonComponentReference.disabled = !reference;
  elements.buttonComponentReferenceLabel.textContent = reference?.label ?? '控件来源';
  elements.buttonComponentReference.textContent = reference?.name ?? '';
  elements.buttonComponentReference.title = reference
    ? `定位到“${reference.name}”${reference.detail ? ` · ${reference.detail}` : ''}`
    : '';
  if (!isButton) syncDisabledCondition(null);
  else syncDisabledCondition(node);
}

function syncFontNodeProperties(node) {
  const component = getFontNodeComponent(node);
  elements.nodeTextStyleProperties.hidden = !component;
  if (!component) {
    elements.nodeFontFamily.replaceChildren();
    elements.nodeFontSource.textContent = '';
    return;
  }
  replaceNodeFontFamilyOptions(projectFontResolver.getSystemCatalog().families);
  const font = component.style?.fontResourceId ? customFontLibrary.get(component.style.fontResourceId) : customFontLibrary.getByFamily(component.style?.family);
  elements.nodeFontSource.textContent = font ? `自定义 · ${font.name}` : '系统字体';
  const style = component.style ?? {};
  elements.nodeTextContent.value = component.text ?? ''; elements.nodeTextSize.value = Math.max(1, Number(style.size) || 36); elements.nodeTextWeight.value = String(style.weight ?? '700'); elements.nodeTextItalic.checked = Boolean(style.italic); elements.nodeTextAlign.value = ['left', 'center', 'right'].includes(style.align) ? style.align : 'center'; elements.nodeTextVerticalAlign.value = ['start', 'center', 'end'].includes(style.verticalAlign) ? style.verticalAlign : 'center'; elements.nodeTextColor.value = String(style.color ?? '#ffffff'); elements.nodeTextStrokeEnabled.checked = Boolean(style.strokeEnabled); elements.nodeTextStrokeColor.value = String(style.strokeColor ?? '#111827'); elements.nodeTextStrokeWidth.value = Math.max(0, Number(style.strokeWidth) || 0); elements.nodeTextStrokeFields.hidden = !elements.nodeTextStrokeEnabled.checked; elements.nodeTextShadowEnabled.checked = Boolean(style.shadowEnabled); elements.nodeTextShadowColor.value = String(style.shadowColor ?? '#000000'); elements.nodeTextShadowX.value = Number(style.shadowX) || 0; elements.nodeTextShadowY.value = Number(style.shadowY) || 0; elements.nodeTextShadowBlur.value = Math.max(0, Number(style.shadowBlur) || 0); elements.nodeTextShadowFields.hidden = !elements.nodeTextShadowEnabled.checked;
  renderInspectorFontPreview(component);
}

// [DIY新增-文字节点样式保存] 只更新当前画布节点副本，模板与其他节点保持独立。
function updateSelectedFontNodeStyle() {
  const node = activeNodeId ? getNode(activeNodeId) : null; const component = getFontNodeComponent(node); if (!node || !component) return;
  const before = captureProjectHistorySnapshot(); const number = (input, min, max, fallback = 0) => Math.min(max, Math.max(min, Number.isFinite(Number(input.value)) ? Number(input.value) : fallback));
  const next = structuredClone(component); next.text = elements.nodeTextContent.value; next.style = { ...next.style, size: Math.round(number(elements.nodeTextSize, 1, 240, 36)), weight: elements.nodeTextWeight.value, italic: elements.nodeTextItalic.checked, align: elements.nodeTextAlign.value, verticalAlign: elements.nodeTextVerticalAlign.value, color: elements.nodeTextColor.value, strokeEnabled: elements.nodeTextStrokeEnabled.checked, strokeColor: elements.nodeTextStrokeColor.value, strokeWidth: Math.round(number(elements.nodeTextStrokeWidth, 0, 32)), shadowEnabled: elements.nodeTextShadowEnabled.checked, shadowColor: elements.nodeTextShadowColor.value, shadowX: number(elements.nodeTextShadowX, -80, 80), shadowY: number(elements.nodeTextShadowY, -80, 80), shadowBlur: number(elements.nodeTextShadowBlur, 0, 80) }; node.fontComponent = next;
  renderSceneNodes(); selectNode(node.id); recordProjectHistoryFromSnapshot(before, { historyLabel: `修改文字样式 ${node.name}` });
}

// [DIY文字属性预览] 字体下拉框下方必须始终展示当前文字节点的真实字体效果，不能保留贴图资源的等待占位。
function renderInspectorFontPreview(component) {
  elements.ddImageName.textContent = component?.name ?? '未找到字体控件';
  elements.ddImageInfo.textContent = component ? `${component.style.family} · ${component.style.size}px · 字体预览` : '字体控件资源不可用';
  const preview = document.createElement('span');
  preview.className = 'scene-font-text inspector-font-preview';
  if (component) {
    preview.textContent = component.text || '示例文字';
    preview.style.fontFamily = component.style.family;
    preview.style.fontSize = `${component.style.size}px`;
    preview.style.fontWeight = component.style.weight;
    preview.style.fontStyle = component.style.italic ? 'italic' : 'normal';
    preview.style.color = component.style.color;
    preview.style.webkitTextStroke = '0 transparent';
    preview.style.textShadow = getFontTextEffects(component.style);
  }
  elements.ddImagePreview.replaceChildren(preview);
}

function updateSelectedFontNodeFamily() {
  const node = activeNodeId ? getNode(activeNodeId) : null;
  const component = getFontNodeComponent(node);
  if (!node || !component) return;
  const historyBefore = captureProjectHistorySnapshot();
  const selected = elements.nodeFontFamily.selectedOptions[0];
  const next = structuredClone(component);
  next.style = {
    ...next.style,
    family: elements.nodeFontFamily.value,
    fontResourceId: selected?.dataset.fontResourceId || null,
  };
  node.fontComponent = next;
  renderSceneNodes();
  selectNode(node.id);
  recordProjectHistoryFromSnapshot(historyBefore);
}

function revealSelectedButtonComponent() {
  const node = activeNodeId ? getNode(activeNodeId) : null;
  if (!node || node.type !== '按钮') return;
  const component = buttonComponentLibrary.get(node.componentId);
  if (!component) return;
  // 先切回控件页，再以组件 ID 精确定位；不借助名称搜索，避免同名项或重命名后跳错。
  variablePanelController.showControlsPanel();
  pinnedButtonComponentId = component.id;
  clearAssetSearch();
  renderButtonFolder();
  focusResourceSource('[data-button-component-id]', component.id);
}

// [DIY修复-资源来源定位] “来源”不是搜索功能：必须按稳定 ID 打开所属目录，并滚动/高亮实际资源卡。
// 原生资源显示名会省略 IMAGE_ 前缀，若按显示名搜索会找不到正确卡片。
function focusResourceSource(selector, id) {
  const item = [...elements.assetList.querySelectorAll(selector)]
    .find((candidate) => String(candidate.dataset.resourceId ?? candidate.dataset.buttonComponentId ?? candidate.dataset.fontComponentId) === String(id));
  if (!item) return;
  elements.assetList.querySelectorAll('.is-source-highlight').forEach((candidate) => candidate.classList.remove('is-source-highlight'));
  item.classList.add('is-source-highlight');
  item.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function revealSelectedNodeSource() {
  const node = activeNodeId ? getNode(activeNodeId) : null;
  const reference = getNodeSourceReference(node);
  if (!reference) return;
  if (reference.kind === 'button') {
    revealSelectedButtonComponent();
    return;
  }
  variablePanelController.showControlsPanel();
  pinnedButtonComponentId = null;
  clearAssetSearch();
  if (reference.kind === 'text') {
    renderTextFolder();
    focusResourceSource('[data-font-component-id]', reference.id);
  } else if (reference.kind === 'shape') {
    renderShapeImageFolder();
    focusResourceSource('[data-resource-id]', reference.id);
  } else if (reference.kind === 'custom') {
    renderCustomImageFolder();
    focusResourceSource('[data-resource-id]', reference.id);
  } else if (reference.kind === 'native') {
    renderNativeImageFolder();
    focusResourceSource('[data-resource-id]', reference.id);
  }
}

function syncNodePropertySections(node) {
  const hasNode = Boolean(node);
  // 没有选中节点时，属性栏只保留“未选中节点”摘要，避免空输入框造成误导。
  elements.nodeBasicProperties.hidden = !hasNode;
  elements.nodeGeometryProperties.hidden = !hasNode;
  // 按钮的外形与内部图层由控件自身管理；画布只提供位置，点击范围后续单独定义。
  const buttonCannotResize = node?.type === '按钮';
  elements.nodeGeometryProperties.classList.toggle('is-button-node', buttonCannotResize);
  elements.nodeWidthField.hidden = buttonCannotResize;
  elements.nodeHeightField.hidden = buttonCannotResize;
  // 按钮的来源已在基础区精确定位，贴图也由左侧资源区拖入确定；当前仅文字保留渲染预览。
  const showExtendedProperties = hasNode && node.type === '文字';
  elements.nodeRenderProperties.hidden = !showExtendedProperties;
  // 点击动作是画布按钮自身的属性，文字控件暂不提供交互入口。
  elements.nodeInteractionProperties.hidden = node?.type !== '按钮';
}

function syncButtonActionSummary(node) {
  if (!elements.actionValue) return;
  elements.actionValue.replaceChildren();
  const actions = Array.isArray(node?.buttonActions) ? node.buttonActions : [];
  if (actions.length) {
    const counts = new Map();
    actions.forEach((action) => counts.set(action.type, (counts.get(action.type) ?? 0) + 1));
    counts.forEach((count, type) => {
      const chip = document.createElement('b');
      chip.className = 'button-action-summary-chip';
      chip.textContent = count > 1 ? `${type} ×${count}` : type;
      elements.actionValue.append(chip);
    });
    return;
  }
  // 兼容此前可能手工填写的旧 action 文本，但不把它误解析为当前尚未定义的动作结构。
  const hasLegacyAction = node?.type === '按钮' && String(node.action ?? 'null').trim() !== '' && node.action !== 'null';
  elements.actionValue.textContent = hasLegacyAction ? '已有旧动作文本' : '暂无动作';
}

function cloneButtonActionValue(value) {
  return actionDraftUtils.cloneActions(value);
}

function getButtonActionDraft() {
  return buttonActionSession?.draft ?? [];
}

function getButtonActionSessionAction(actionId) {
  return getButtonActionDraft().find((action) => action.id === actionId) ?? null;
}

function getButtonActionVariableEntry(action) {
  const reference = action?.variable;
  return reference?.scope && reference?.id ? variableLibrary.get(reference.scope, reference.id) : null;
}

function defaultButtonActionValue(entry) {
  return actionDraftUtils.defaultVariableValue(entry);
}

function normalizeButtonActionValue(entry, value) {
  return actionDraftUtils.normalizeVariableValue(entry, value);
}

function createButtonAction(type) {
  return actionDraftUtils.createAction(type, {
    defaultSceneId: sceneManager.getActiveScene()?.id ?? sceneManager.getScenes()[0]?.id ?? null,
  });
}

function isButtonActionTypeAvailable(actionType) {
  return actionDraftUtils.isActionTypeAvailable(getButtonActionDraft(), actionType);
}

function syncButtonActionTypeMenu() {
  document.querySelectorAll('[data-button-action-type]').forEach((button) => {
    const actionType = button.dataset.buttonActionType;
    const available = isButtonActionTypeAvailable(actionType);
    button.disabled = !available;
    button.title = available ? '' : '此动作已存在，或与当前场景去向动作冲突';
  });
}

function pushButtonActionSessionHistory() {
  if (!buttonActionSession) return;
  const snapshot = {
    draft: cloneButtonActionValue(buttonActionSession.draft),
    variables: variableLibrary.getSnapshot(),
  };
  const current = buttonActionSession.history[buttonActionSession.cursor];
  if (JSON.stringify(current) === JSON.stringify(snapshot)) return;
  buttonActionSession.history = buttonActionSession.history.slice(0, buttonActionSession.cursor + 1);
  buttonActionSession.history.push(snapshot);
  buttonActionSession.cursor = buttonActionSession.history.length - 1;
}

function restoreButtonActionSessionHistory(nextCursor) {
  if (!buttonActionSession) return false;
  const cursor = Math.max(0, Math.min(buttonActionSession.history.length - 1, nextCursor));
  if (cursor === buttonActionSession.cursor) return false;
  buttonActionSession.cursor = cursor;
  const snapshot = buttonActionSession.history[cursor];
  buttonActionSession.draft = cloneButtonActionValue(snapshot.draft);
  // [DIY按钮动作-局部变量撤回] 在动作窗口中新建的变量也属于临时分支；撤回/重做必须连同变量库一起恢复。
  variableLibrary.restoreSnapshot(snapshot.variables);
  variablePanelController.refresh();
  conditionEditorController.renderVariableReferences();
  conditionEditorController.renderAutocomplete();
  activeButtonActionVariableId = null;
  activeButtonActionLevelId = null;
  activeButtonActionPopupId = null;
  elements.buttonActionVariablePicker.hidden = true;
  elements.buttonActionLevelPicker.hidden = true;
  elements.buttonActionPopupPicker.hidden = true;
  syncButtonActionInteractionShield();
  renderButtonActionPreview();
  return true;
}

function commitButtonActionDraft() {
  if (buttonActionSession) buttonActionSession.validationError = null;
  elements.buttonActionValidationMessage.hidden = true;
  elements.buttonActionValidationMessage.textContent = '';
  elements.buttonActionValidationMessage.closest('.button-action-body')?.classList.remove('has-validation-message');
  pushButtonActionSessionHistory();
  renderButtonActionPreview();
}

function renderButtonActionScenePicker(action) {
  const select = document.createElement('select');
  select.className = 'button-action-inline-select';
  select.dataset.buttonActionScene = action.id;
  sceneManager.getScenes().forEach((scene) => {
    const option = document.createElement('option');
    option.value = scene.id;
    option.textContent = scene.name;
    option.selected = scene.id === action.sceneId;
    select.append(option);
  });
  return select;
}

function renderButtonActionVariableFields(action) {
  const fields = document.createElement('div');
  fields.className = 'button-action-variable-fields';
  const entry = getButtonActionVariableEntry(action);
  const picker = document.createElement('button');
  picker.type = 'button';
  picker.className = 'button-action-variable-select';
  picker.dataset.openButtonActionVariablePicker = action.id;
  picker.textContent = entry ? `${action.variable.scope}.${entry.name}` : '选择变量';
  fields.append(picker);
  if (!entry) return fields;
  if (entry.type === 'bool') {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = `button-action-bool${action.value === 'true' ? ' is-true' : ''}`;
    toggle.dataset.buttonActionBool = action.id;
    toggle.textContent = action.value === 'true' ? 'true' : 'false';
    fields.append(toggle);
    return fields;
  }
  const value = document.createElement('input');
  value.className = 'button-action-value-input';
  value.dataset.buttonActionValue = action.id;
  value.type = entry.type === 'int' || entry.type === 'float' ? 'text' : 'text';
  value.inputMode = entry.type === 'int' || entry.type === 'float' ? 'decimal' : 'text';
  value.value = action.value ?? '';
  value.placeholder = entry.type === 'float' ? '输入小数' : (entry.type === 'int' ? '输入整数' : '输入文本');
  fields.append(value);
  return fields;
}

function getButtonActionLevel(action) {
  return levelPanelController.getLevels().find((level) => level.id === action?.levelId) ?? null;
}

function renderButtonActionLevelFields(action) {
  const fields = document.createElement('div');
  fields.className = 'button-action-level-fields';
  const picker = document.createElement('button');
  const level = getButtonActionLevel(action);
  picker.type = 'button';
  picker.className = 'button-action-variable-select';
  picker.dataset.openButtonActionLevelPicker = action.id;
  picker.textContent = level ? level.name : '选择关卡';
  picker.title = level?.fileName ? `${level.name}（${level.fileName}）` : '选择关卡';
  fields.append(picker);
  if (!level) {
    const warning = document.createElement('small');
    warning.className = 'button-action-level-warning';
    warning.textContent = '未选择关卡';
    fields.append(warning);
  }
  return fields;
}

// [DIY新增-弹窗动作参数] “弹出弹窗”只保存已完整创建的弹窗 ID；显示名称每次从会话弹窗库解析，
// 从而让弹窗改名后动作预览自动同步，无需在动作里复制名称。
function getButtonActionPopup(action) {
  return popupPanelController.getPopups().find((popup) => popup.id === action?.popupId) ?? null;
}

function renderButtonActionPopupFields(action) {
  const fields = document.createElement('div');
  fields.className = 'button-action-level-fields';
  const popup = getButtonActionPopup(action);
  const picker = document.createElement('button');
  picker.type = 'button';
  picker.className = 'button-action-variable-select';
  picker.dataset.openButtonActionPopupPicker = action.id;
  picker.textContent = popup ? popup.name : '选择弹窗';
  picker.title = popup?.title ? `${popup.name}（${popup.title}）` : '选择弹窗';
  fields.append(picker);
  if (!popup) {
    const warning = document.createElement('small');
    warning.className = 'button-action-level-warning';
    warning.textContent = '未选择弹窗';
    fields.append(warning);
  }
  return fields;
}

function renderButtonActionPreview() {
  const list = elements.buttonActionPreviewList;
  if (!list) return;
  list.replaceChildren();
  const actions = getButtonActionDraft();
  actions.forEach((action, index) => {
    const row = document.createElement('article');
    row.className = 'button-action-preview-entry';
    const validationError = buttonActionSession?.validationError;
    if (validationError?.actionId === action.id) {
      row.classList.add('is-invalid');
      row.dataset.buttonActionInvalid = 'true';
    }
    // 选择前只用黄色提示；关闭动作窗口时会明确确认并移除未完成动作。
    if ((action.type === '进入关卡' && !getButtonActionLevel(action)) || (action.type === '弹出弹窗' && !getButtonActionPopup(action))) row.classList.add('is-warning');
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'button-action-delete';
    remove.dataset.deleteButtonAction = action.id;
    remove.title = '删除动作';
    remove.setAttribute('aria-label', `删除动作：${action.type}`);
    remove.textContent = '×';
    // [DIY停用-动作排序] 用户确认动作顺序由功能语义固定，不提供上移/下移入口；仅保留删除操作。
    const indexBadge = document.createElement('span');
    indexBadge.textContent = String(index + 1);
    const title = document.createElement('strong');
    title.textContent = action.type;
    const parameter = document.createElement('div');
    parameter.className = 'button-action-parameter';
    if (action.type === '设置场景' || action.type === '设置默认场景') parameter.append(renderButtonActionScenePicker(action));
    else if (action.type === '设置变量') parameter.append(renderButtonActionVariableFields(action));
    else if (action.type === '进入关卡') parameter.append(renderButtonActionLevelFields(action));
    else if (action.type === '弹出弹窗') parameter.append(renderButtonActionPopupFields(action));
    else {
      const pending = document.createElement('small');
      pending.textContent = '参数待后续定义';
      parameter.append(pending);
    }
    row.append(remove, indexBadge, title, parameter);
    list.append(row);
  });
  elements.buttonActionPreviewEmpty.hidden = actions.length > 0;
  elements.buttonActionPagination.hidden = true;
  syncButtonActionTypeMenu();
}

function closeButtonActionTypeMenu() {
  elements.buttonActionTypeMenu.hidden = true;
  elements.addButtonAction.setAttribute('aria-expanded', 'false');
  syncButtonActionInteractionShield();
}

// [DIY动作选择器遮罩] 参数选择器和新增动作菜单都属于当前动作窗口的前景层；
// 浮层存在时用透明遮罩截断其余区域的鼠标事件，防止用户误改或关闭底层草稿。
function syncButtonActionInteractionShield() {
  if (!elements.buttonActionInteractionShield) return;
  const isOpen = !elements.buttonActionTypeMenu.hidden
    || !elements.buttonActionVariablePicker.hidden
    || !elements.buttonActionLevelPicker.hidden
    || !elements.buttonActionPopupPicker.hidden;
  elements.buttonActionInteractionShield.hidden = !isOpen;
}

function getButtonActionValidationError() {
  const scenes = new Set(sceneManager.getScenes().map((scene) => scene.id));
  for (const action of getButtonActionDraft()) {
    if ((action.type === '设置场景' || action.type === '设置默认场景') && !scenes.has(action.sceneId)) {
      return { actionId: action.id, message: '请选择有效的目标场景。' };
    }
    if (action.type !== '设置变量') continue;
    const entry = getButtonActionVariableEntry(action);
    if (!entry) return { actionId: action.id, message: '请先选择一个变量。' };
    const normalized = normalizeButtonActionValue(entry, action.value);
    if (entry.type === 'int' && !/^-?\d+$/.test(String(action.value ?? '').trim())) {
      return { actionId: action.id, message: '整数变量只能填写整数。' };
    }
    if (entry.type === 'float' && !Number.isFinite(Number(action.value))) {
      return { actionId: action.id, message: '浮点变量必须填写有效数字。' };
    }
    if (entry.type === 'bool' && !['true', 'false'].includes(String(action.value))) {
      return { actionId: action.id, message: '布尔变量只能为 true 或 false。' };
    }
    action.value = normalized;
  }
  return null;
}

// [DIY动作未完成清理] 进入关卡和弹出弹窗可临时留空供用户选择；离开前由制作器内置窗口确认后才丢弃，避免保存失效引用。
function discardIncompleteButtonActionsBeforeClose() {
  const draft = getButtonActionDraft();
  const incomplete = draft.filter((action) => (
    (action.type === '进入关卡' && !getButtonActionLevel(action))
    || (action.type === '弹出弹窗' && !getButtonActionPopup(action))
  ));
  if (!incomplete.length) return true;
  const labels = [...new Set(incomplete.map((action) => action.type))].join('、');
  pendingIncompleteButtonActionIds = new Set(incomplete.map((action) => action.id));
  elements.buttonActionIncompleteMessage.textContent = `以下动作尚未填写完成：${labels}。离开后这些动作不会保存。`;
  if (!elements.buttonActionIncompleteDialog.open) elements.buttonActionIncompleteDialog.showModal();
  return false;
}

function closeButtonActionIncompleteDialog() {
  pendingIncompleteButtonActionIds = null;
  if (elements.buttonActionIncompleteDialog.open) elements.buttonActionIncompleteDialog.close();
}

function confirmDiscardIncompleteButtonActions() {
  const discardedIds = pendingIncompleteButtonActionIds;
  if (!discardedIds?.size || !buttonActionSession) {
    closeButtonActionIncompleteDialog();
    return;
  }
  buttonActionSession.draft = getButtonActionDraft().filter((action) => !discardedIds.has(action.id));
  buttonActionSession.validationError = null;
  activeButtonActionLevelId = null;
  activeButtonActionPopupId = null;
  elements.buttonActionLevelPicker.hidden = true;
  elements.buttonActionPopupPicker.hidden = true;
  closeButtonActionIncompleteDialog();
  requestCloseButtonActionEditor({ skipIncompleteConfirmation: true });
}

function requestCloseButtonActionEditor({ skipIncompleteConfirmation = false } = {}) {
  if (!skipIncompleteConfirmation && !discardIncompleteButtonActionsBeforeClose()) return false;
  const error = getButtonActionValidationError();
  if (!error) {
    elements.buttonActionEditorDialog.close();
    return true;
  }
  buttonActionSession.validationError = error;
  const index = getButtonActionDraft().findIndex((action) => action.id === error.actionId);
  buttonActionPreviewPage = Math.floor(Math.max(0, index) / buttonActionPreviewPageSize) + 1;
  elements.buttonActionValidationMessage.textContent = `无法关闭：${error.message}`;
  elements.buttonActionValidationMessage.hidden = false;
  elements.buttonActionValidationMessage.closest('.button-action-body')?.classList.add('has-validation-message');
  renderButtonActionPreview();
  queueMicrotask(() => elements.buttonActionPreviewList.querySelector('[data-button-action-invalid] [data-button-action-scene], [data-button-action-invalid] [data-open-button-action-level-picker], [data-button-action-invalid] [data-open-button-action-popup-picker], [data-button-action-invalid] [data-open-button-action-variable-picker], [data-button-action-invalid] [data-button-action-value], [data-button-action-invalid] [data-button-action-bool]')?.focus());
  return false;
}

function openSelectedButtonActionEditor() {
  const node = activeNodeId ? getNode(activeNodeId) : null;
  if (!node || node.type !== '按钮') return;
  const draft = cloneButtonActionValue(Array.isArray(node.buttonActions) ? node.buttonActions : []);
  beginActionEditorSession({
    kind: 'button',
    draft,
    title: '点击动作',
    description: '按钮被点击后按顺序执行',
    historyBefore: captureProjectHistorySnapshot(),
    nodeId: node.id,
    allowVariableCreation: true,
  });
}

// [DIY新增-弹窗回调动作会话] 复用按钮动作的类型、参数与校验 UI，但只回填弹窗编辑草稿；
// 外部工程历史必须等到弹窗编辑器整体保存时才写入。
function openPopupCallbackActionEditor({ slot, actions, onCommit } = {}) {
  if (typeof onCommit !== 'function' || !slot) return;
  beginActionEditorSession({
    kind: 'popup',
    draft: cloneButtonActionValue(actions),
    title: '执行动作',
    description: '弹窗按钮被点击后按顺序执行',
    historyBefore: captureProjectHistorySnapshot(),
    onCommit,
    // [DIY动作变量历史] 弹窗回调可新建真实全局变量；保存成功后先独立写“新增变量”历史，再回填弹窗草稿。
    allowVariableCreation: true,
  });
}

function beginActionEditorSession({ kind = 'button', draft = [], title, description, historyBefore = null, nodeId = null, onCommit = null, allowVariableCreation = true } = {}) {
  // 局部撤回与外部工程历史隔离：窗口打开后只改草稿，关闭时才交由对应宿主应用。
  buttonActionSession = {
    kind,
    nodeId,
    historyBefore,
    // [DIY动作变量历史] 变量是真实全局数据，保存成功即写外部历史；此基线只追踪已提交变量，不能覆盖最终动作历史的原始快照。
    variableHistoryBefore: historyBefore ? structuredClone(historyBefore) : null,
    onCommit,
    allowVariableCreation,
    draft: cloneButtonActionValue(draft),
    history: [{ draft: cloneButtonActionValue(draft), variables: variableLibrary.getSnapshot() }],
    cursor: 0,
  };
  elements.buttonActionEditorTitle.textContent = title || '点击动作';
  elements.buttonActionEditorDescription.textContent = description || '按钮被点击后按顺序执行';
  buttonActionPreviewPage = 1;
  activeButtonActionVariableId = null;
  activeButtonActionLevelId = null;
  activeButtonActionPopupId = null;
  elements.buttonActionVariablePicker.hidden = true;
  elements.buttonActionLevelPicker.hidden = true;
  elements.buttonActionPopupPicker.hidden = true;
  closeButtonActionTypeMenu();
  renderButtonActionPreview();
  if (!elements.buttonActionEditorDialog.open) elements.buttonActionEditorDialog.showModal();
}

// [DIY动作变量历史] 动作草稿未关闭前不写动作历史，但从变量选择器真正新增的全局变量必须立即保留在外部时间线。
function commitActionSessionVariableHistory(session) {
  const historyBefore = session?.variableHistoryBefore;
  if (!historyBefore) return false;
  const variableOnlySnapshot = captureProjectHistorySnapshot();
  // 动作草稿尚未写入画布；仍须保留完整 Scenes 快照对象，不能误用动作数组克隆工具而把场景快照变成空数组。
  variableOnlySnapshot.scenes = structuredClone(historyBefore.scenes);
  const variablesChanged = JSON.stringify(historyBefore.variables) !== JSON.stringify(variableOnlySnapshot.variables);
  if (!variablesChanged) return false;
  const label = describeProjectHistoryAction(historyBefore, variableOnlySnapshot);
  if (!projectHistory.record(label, variableOnlySnapshot)) return false;
  // 多次新增变量要各自留下独立记录；下一次仅比较本次提交之后的变量状态。
  session.variableHistoryBefore = structuredClone(variableOnlySnapshot);
  pruneCustomAssetHistoryCache();
  markProjectDirty();
  renderProjectHistoryList();
  return true;
}

function finishButtonActionEditorSession() {
  const session = buttonActionSession;
  if (!session) return;
  if (session.kind === 'popup') {
    commitActionSessionVariableHistory(session);
    session.onCommit?.(cloneButtonActionValue(session.draft));
    buttonActionSession = null;
    activeButtonActionVariableId = null;
    activeButtonActionLevelId = null;
    activeButtonActionPopupId = null;
    elements.buttonActionVariablePicker.hidden = true;
    elements.buttonActionLevelPicker.hidden = true;
    elements.buttonActionPopupPicker.hidden = true;
    syncButtonActionInteractionShield();
    return;
  }
  const node = getNode(session.nodeId);
  // 动作尚未写回节点，先提交变量可让时间线稳定保持“新增变量 → 修改按钮动作”。
  commitActionSessionVariableHistory(session);
  if (node?.type === '按钮') node.buttonActions = cloneButtonActionValue(session.draft);
  buttonActionSession = null;
  activeButtonActionVariableId = null;
  activeButtonActionLevelId = null;
  activeButtonActionPopupId = null;
  elements.buttonActionVariablePicker.hidden = true;
  elements.buttonActionLevelPicker.hidden = true;
  elements.buttonActionPopupPicker.hidden = true;
  syncButtonActionInteractionShield();
  if (node) syncButtonActionSummary(node);
  recordProjectHistoryFromSnapshot(session.historyBefore, { historyLabel: `修改按钮动作 ${node?.name || '未命名'}` });
}

function renderButtonActionVariablePicker() {
  const container = elements.buttonActionVariablePickerList;
  const query = String(elements.buttonActionVariableSearch.value ?? '').trim().toLocaleLowerCase();
  container.replaceChildren();
  let groupCount = 0;
  variableLibrary.scopes.forEach((scope) => {
    const scopeMatches = scope.toLocaleLowerCase().includes(query);
    const entries = variableLibrary.list(scope).filter((entry) => {
      const haystack = `${entry.name} ${entry.type} ${scope}`.toLocaleLowerCase();
      return !query || haystack.includes(query);
    });
    // 搜索时隐藏不匹配的分区；清空搜索仍显示完整的 Save / Data / Config 树与新建入口。
    if (query && !scopeMatches && !entries.length) return;
    groupCount += 1;
    const group = document.createElement('section');
    group.className = 'button-action-variable-group';
    const heading = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = scope;
    heading.append(title);
    // 弹窗编辑必须等整体保存才进入工程历史；因此回调动作只选择已有变量，不在此处提前创建全局变量。
    if (buttonActionSession?.allowVariableCreation !== false) {
      const create = document.createElement('button');
      create.type = 'button';
      create.dataset.createButtonActionVariable = scope;
      create.textContent = '＋ 新建变量';
      heading.append(create);
    }
    group.append(heading);
    if (!entries.length) {
      const empty = document.createElement('small');
      empty.textContent = query ? '没有匹配的变量' : '暂无变量';
      group.append(empty);
    } else {
      entries.forEach((entry) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.dataset.buttonActionVariableSelect = entry.id;
        option.dataset.buttonActionVariableScope = scope;
        const name = document.createElement('b');
        name.textContent = entry.name;
        const type = document.createElement('small');
        type.textContent = entry.type;
        option.append(name, type);
        group.append(option);
      });
    }
    container.append(group);
  });
  if (!groupCount) {
    const empty = document.createElement('small');
    empty.className = 'button-action-variable-empty';
    empty.textContent = '没有匹配的变量';
    container.append(empty);
  }
}

function openButtonActionVariablePicker(actionId) {
  if (!getButtonActionSessionAction(actionId)) return;
  activeButtonActionVariableId = actionId;
  elements.buttonActionVariableSearch.value = '';
  renderButtonActionVariablePicker();
  elements.buttonActionVariablePicker.hidden = false;
  syncButtonActionInteractionShield();
  queueMicrotask(() => elements.buttonActionVariableSearch.focus());
}

function selectButtonActionVariable(scope, variableId) {
  const action = getButtonActionSessionAction(activeButtonActionVariableId);
  const entry = variableLibrary.get(scope, variableId);
  if (!action || !entry) return;
  action.variable = { scope, id: entry.id };
  action.value = defaultButtonActionValue(entry);
  commitButtonActionDraft();
  elements.buttonActionVariablePicker.hidden = true;
  activeButtonActionVariableId = null;
  syncButtonActionInteractionShield();
}

function renderButtonActionLevelPicker() {
  const container = elements.buttonActionLevelPickerList;
  const query = String(elements.buttonActionLevelSearch.value ?? '').trim().toLocaleLowerCase();
  const levels = levelPanelController.getLevels().filter((level) => {
    const haystack = `${level.name} ${level.fileName ?? ''}`.toLocaleLowerCase();
    return !query || haystack.includes(query);
  });
  container.replaceChildren();
  if (!levels.length) {
    const empty = document.createElement('small');
    empty.className = 'button-action-level-empty';
    empty.textContent = query ? '没有匹配的关卡' : '当前还没有可选择的关卡';
    container.append(empty);
    return;
  }
  levels.forEach((level) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'button-action-level-option';
    option.dataset.buttonActionLevelSelect = level.id;
    const name = document.createElement('b');
    name.textContent = level.name;
    const fileName = document.createElement('small');
    fileName.textContent = level.fileName || 'βdiy 关卡';
    option.append(name, fileName);
    container.append(option);
  });
}

function openButtonActionLevelPicker(actionId) {
  if (!getButtonActionSessionAction(actionId)) return;
  activeButtonActionLevelId = actionId;
  elements.buttonActionLevelSearch.value = '';
  renderButtonActionLevelPicker();
  elements.buttonActionLevelPicker.hidden = false;
  syncButtonActionInteractionShield();
  queueMicrotask(() => elements.buttonActionLevelSearch.focus());
}

function selectButtonActionLevel(levelId) {
  const action = getButtonActionSessionAction(activeButtonActionLevelId);
  const level = levelPanelController.getLevels().find((entry) => entry.id === levelId);
  if (!action || !level) return;
  action.levelId = level.id;
  commitButtonActionDraft();
  elements.buttonActionLevelPicker.hidden = true;
  activeButtonActionLevelId = null;
  syncButtonActionInteractionShield();
}

// [DIY新增-弹窗动作搜索] 复用动作窗口中的浮层结构，列出当前会话已完整保存的弹窗。
// 弹窗名称与标题都进入搜索索引，用户可以在弹窗较多时快速定位目标。
function renderButtonActionPopupPicker() {
  const container = elements.buttonActionPopupPickerList;
  // 弹窗必须先在左侧“弹窗”页完整保存；动作选择器只负责搜索并引用既有项。
  const query = String(elements.buttonActionPopupSearch.value ?? '').trim().toLocaleLowerCase();
  const popups = popupPanelController.getPopups().filter((popup) => {
    const haystack = `${popup.name} ${popup.title ?? ''}`.toLocaleLowerCase();
    return !query || haystack.includes(query);
  });
  container.replaceChildren();
  if (!popups.length) {
    const empty = document.createElement('small');
    empty.className = 'button-action-level-empty';
    empty.textContent = query ? '没有匹配的弹窗' : '当前还没有可选择的弹窗';
    container.append(empty);
    return;
  }
  popups.forEach((popup) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'button-action-level-option';
    option.dataset.buttonActionPopupSelect = popup.id;
    const name = document.createElement('b');
    name.textContent = popup.name;
    const title = document.createElement('small');
    title.textContent = `${popup.mode === 0 ? '单按钮' : '双按钮'} · ${popup.title || '未填写标题'}`;
    option.append(name, title);
    container.append(option);
  });
}

function openButtonActionPopupPicker(actionId) {
  if (!getButtonActionSessionAction(actionId)) return;
  activeButtonActionPopupId = actionId;
  elements.buttonActionPopupSearch.value = '';
  renderButtonActionPopupPicker();
  elements.buttonActionPopupPicker.hidden = false;
  syncButtonActionInteractionShield();
  queueMicrotask(() => elements.buttonActionPopupSearch.focus());
}

function selectButtonActionPopup(popupId) {
  const action = getButtonActionSessionAction(activeButtonActionPopupId);
  const popup = popupPanelController.getPopups().find((entry) => entry.id === popupId);
  if (!action || !popup) return;
  action.popupId = popup.id;
  commitButtonActionDraft();
  elements.buttonActionPopupPicker.hidden = true;
  activeButtonActionPopupId = null;
  syncButtonActionInteractionShield();
}

function createButtonActionVariable(scope) {
  if (buttonActionSession?.allowVariableCreation === false) return;
  const actionId = activeButtonActionVariableId;
  if (!actionId || !variableLibrary.scopes.includes(scope)) return;
  // 新建变量继续沿用变量面板的类型校验；保存后的全局历史会被动作会话事务暂存。
  variablePanelController.openEditor(scope, null, {
    onSaved: (saved) => {
      const entry = Array.isArray(saved) ? saved[0] : saved;
      // 先回填动作草稿，再在当前事件完成后提交外部变量历史；避免保存变量时同步重绘历史面板打断动作编辑窗口。
      if (entry && getButtonActionSessionAction(actionId)) {
        activeButtonActionVariableId = actionId;
        selectButtonActionVariable(scope, entry.id);
      }
      // 即使用户紧接着删掉设置变量动作，真正创建的变量也必须保留独立历史。
      queueMicrotask(() => commitActionSessionVariableHistory(buttonActionSession));
    },
  });
}

function dependencyReferenceKey(kind, targetId) {
  return `${kind}:${targetId}`;
}

function conditionUsesVariable(expression, scope, name) {
  const reference = `${scope}.${name}`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const boundary = '[\\s()!+*/<>=&|,\\-]';
  return new RegExp(`(?:^|${boundary})${reference}(?=$|${boundary})`, 'i').test(String(expression ?? ''));
}

function forEachSceneNode(callback, { excludeSceneId = null } = {}) {
  sceneManager.forEachNode(callback, { excludeSceneId });
}

function forEachSceneButtonNode(callback, options = {}) {
  forEachSceneNode((scene, node) => {
    if (node.type === '按钮') callback(scene, node);
  }, options);
}

function getSceneNodeDependencyLabel(scene, node) {
  return `场景“${scene.name}”的${node.type}节点“${node.name}”`;
}

function collectVariableConditionReferences(scope, entry) {
  const references = [];
  forEachSceneNode((scene, node) => {
    const label = getSceneNodeDependencyLabel(scene, node);
    if (conditionUsesVariable(node.visibleCondition, scope, entry.name)) {
      references.push(`${label}：可视条件`);
    }
    if (node.type === '按钮' && conditionUsesVariable(node.disabledCondition, scope, entry.name)) {
      references.push(`${label}：禁用条件`);
    }
  });
  return references;
}

function collectVariableDependencyReferences(scope, entry) {
  const references = [];
  forEachSceneButtonNode((scene, node) => {
    (node.buttonActions ?? []).forEach((action) => {
      if (action?.type === '设置变量' && action.variable?.scope === scope && action.variable?.id === entry.id) {
        references.push(`场景“${scene.name}”的按钮“${node.name}”：设置变量动作`);
      }
    });
  });
  references.push(...collectVariableConditionReferences(scope, entry));
  levelPanelController.getLevels().forEach((level) => {
    (level.victoryActions ?? []).forEach((action) => {
      if (action?.variable?.scope === scope && action.variable?.id === entry.id) {
        references.push(`关卡“${level.name}”：胜利后设置的变量`);
      }
    });
  });
  return references;
}

function collectSceneDependencyReferences(sceneId) {
  const references = [];
  forEachSceneButtonNode((scene, node) => {
    (node.buttonActions ?? []).forEach((action) => {
      if ((action?.type === '设置场景' || action?.type === '设置默认场景') && action.sceneId === sceneId) {
        references.push(`场景“${scene.name}”的按钮“${node.name}”：${action.type}动作`);
      }
    });
  }, { excludeSceneId: sceneId });
  return references;
}

function collectLevelDependencyReferences(levelId) {
  const references = [];
  forEachSceneButtonNode((scene, node) => {
    (node.buttonActions ?? []).forEach((action) => {
      if (action?.type === '进入关卡' && action.levelId === levelId) {
        references.push(`场景“${scene.name}”的按钮“${node.name}”：进入关卡动作`);
      }
    });
  });
  return references;
}

// [DIY弹窗依赖扫描] 弹窗既可能被画布按钮调用，也可能被其他已保存弹窗的回调调用；删除前必须完整列出。
function collectPopupDependencyReferences(popupId) {
  const references = [];
  forEachSceneButtonNode((scene, node) => {
    (node.buttonActions ?? []).forEach((action) => {
      if (action?.type === '弹出弹窗' && action.popupId === popupId) {
        references.push(`场景“${scene.name}”的按钮“${node.name}”：弹出弹窗动作`);
      }
    });
  });
  popupPanelController.getPopups().forEach((popup) => {
    if (popup.id === popupId) return;
    [['single', '单按钮'], ['left', '左按钮'], ['right', '右按钮']].forEach(([slot, label]) => {
      (popup[slot]?.actions ?? []).forEach((action) => {
        if (action?.type === '弹出弹窗' && action.popupId === popupId) {
          references.push(`弹窗“${popup.name}”的${label}：弹出弹窗动作`);
        }
      });
    });
  });
  return references;
}

function removeButtonActionsMatching(predicate, { excludeSceneId = null } = {}) {
  let removedCount = 0;
  forEachSceneButtonNode((scene, node) => {
    const before = Array.isArray(node.buttonActions) ? node.buttonActions : [];
    const next = before.filter((action) => {
      const matched = predicate(action, scene, node);
      if (matched) removedCount += 1;
      return !matched;
    });
    if (next.length !== before.length) node.buttonActions = next;
  }, { excludeSceneId });
  return removedCount;
}

function removeVariableDependencies(scope, entry) {
  let removedCount = removeButtonActionsMatching((action) => (
    action?.type === '设置变量' && action.variable?.scope === scope && action.variable?.id === entry.id
  ));
  forEachSceneNode((scene, node) => {
    if (conditionUsesVariable(node.visibleCondition, scope, entry.name)) {
      node.visibleCondition = 'true';
      removedCount += 1;
    }
    if (node.type === '按钮' && conditionUsesVariable(node.disabledCondition, scope, entry.name)) {
      node.disabledCondition = 'false';
      removedCount += 1;
    }
  });
  removedCount += levelPanelController.removeVictoryVariableReferences(scope, entry.id);
  if (removedCount) {
    renderSceneNodes();
    selectNode(activeNodeId);
  }
  return removedCount;
}

function removeSceneDependencies(sceneId) {
  const removedCount = removeButtonActionsMatching((action) => (
    (action?.type === '设置场景' || action?.type === '设置默认场景') && action.sceneId === sceneId
  ), { excludeSceneId: sceneId });
  if (removedCount) {
    renderSceneNodes();
    selectNode(activeNodeId);
  }
  return removedCount;
}

function removeLevelDependencies(levelId) {
  const removedCount = removeButtonActionsMatching((action) => action?.type === '进入关卡' && action.levelId === levelId);
  if (removedCount) {
    renderSceneNodes();
    selectNode(activeNodeId);
  }
  return removedCount;
}

function removePopupDependencies(popupId) {
  let removedCount = removeButtonActionsMatching((action) => action?.type === '弹出弹窗' && action.popupId === popupId);
  removedCount += popupPanelController.removePopupActionDependencies(
    (action) => action?.type === '弹出弹窗' && action.popupId === popupId,
    { excludePopupId: popupId },
  );
  if (removedCount) {
    renderSceneNodes();
    selectNode(activeNodeId);
  }
  return removedCount;
}

function closeDependencyDeleteDialog() {
  pendingDependencyDeletion = null;
  if (elements.dependencyDeleteDialog.open) elements.dependencyDeleteDialog.close();
}

function prepareDependencyDeletion({ kind, targetId, title, references, cleanup, execute }) {
  const key = dependencyReferenceKey(kind, targetId);
  if (approvedDependencyDeletion?.key === key) {
    approvedDependencyDeletion = null;
    cleanup();
    return true;
  }
  if (!references.length) return true;
  pendingDependencyDeletion = {
    key,
    execute,
  };
  elements.dependencyDeleteTitle.textContent = `删除${title}？`;
  const conditionHint = kind === 'variable' ? '；命中的条件体将恢复默认值' : '';
  elements.dependencyDeleteMessage.textContent = `该${title}正被以下 ${references.length} 处内容引用。确认后会删除对应动作${conditionHint}。`;
  // 引用过多时由独立滚动列表承载；不能只展示前几项，否则用户无法确认所有将被移除的位置。
  elements.dependencyDeleteReferences.replaceChildren(...references.map((reference) => {
    const item = document.createElement('li');
    item.textContent = reference;
    return item;
  }));
  if (!elements.dependencyDeleteDialog.open) elements.dependencyDeleteDialog.showModal();
  return false;
}

function beginDependencyCleanup() {
  const pending = pendingDependencyDeletion;
  if (!pending) return;
  closeDependencyDeleteDialog();
  elements.dependencyCleanupProgress.value = 12;
  elements.dependencyCleanupStatus.textContent = '正在扫描并准备移除引用…';
  if (!elements.dependencyCleanupDialog.open) elements.dependencyCleanupDialog.showModal();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    elements.dependencyCleanupProgress.value = 58;
    elements.dependencyCleanupStatus.textContent = '正在移除依赖动作和条件体…';
    let completed = false;
    try {
      approvedDependencyDeletion = { key: pending.key };
      completed = Boolean(pending.execute());
      elements.dependencyCleanupProgress.value = 100;
      elements.dependencyCleanupStatus.textContent = completed ? '已完成删除和依赖清理。' : '删除未完成，原内容保持不变。';
    } finally {
      if (approvedDependencyDeletion?.key === pending.key) approvedDependencyDeletion = null;
      window.setTimeout(() => {
        if (elements.dependencyCleanupDialog.open) elements.dependencyCleanupDialog.close();
      }, completed ? 280 : 800);
    }
  }));
}

function prepareVariableDependencyDeletion(scope, entry) {
  return prepareDependencyDeletion({
    kind: 'variable',
    targetId: `${scope}.${entry.id}`,
    title: `变量“${scope}.${entry.name}”`,
    references: collectVariableDependencyReferences(scope, entry),
    cleanup: () => removeVariableDependencies(scope, entry),
    execute: () => variablePanelController.deleteVariableEntry(scope, entry.id),
  });
}

function prepareLevelDependencyDeletion(level) {
  return prepareDependencyDeletion({
    kind: 'level',
    targetId: level.id,
    title: `关卡“${level.name}”`,
    references: collectLevelDependencyReferences(level.id),
    cleanup: () => removeLevelDependencies(level.id),
    execute: () => levelPanelController.deleteLevel(level.id),
  });
}

function preparePopupDependencyDeletion(popup) {
  return prepareDependencyDeletion({
    kind: 'popup',
    targetId: popup.id,
    title: `弹窗“${popup.name}”`,
    references: collectPopupDependencyReferences(popup.id),
    cleanup: () => removePopupDependencies(popup.id),
    execute: () => popupPanelController.deletePopup(popup.id),
  });
}

function syncNodeLockToggle(node) {
  const locked = Boolean(node?.locked);
  elements.nodeLockToggle.hidden = !node;
  elements.nodeLockToggle.disabled = !node;
  elements.nodeLockToggle.classList.toggle('is-locked', locked);
  elements.nodeLockToggle.textContent = locked ? '🔒' : '🔓';
  elements.nodeLockToggle.title = locked ? '解除节点锁定' : '锁定节点';
  elements.nodeLockToggle.setAttribute('aria-label', elements.nodeLockToggle.title);
}

function syncSelectedButtonEdit(node) {
  const isButton = node?.type === '按钮';
  elements.editSelectedButton.hidden = !isButton;
  elements.editSelectedButton.disabled = !isButton;
}

// [DIY新增-统一节点锁定] 属性栏和图层行共用同一入口，确保画布、图层和历史记录同步。
function toggleSceneNodeLock(nodeId) {
  const node = getNode(nodeId);
  if (!node) return false;
  const historyBefore = captureProjectHistorySnapshot();
  node.locked = !node.locked;
  renderSceneNodes();
  // 锁定后仍保留当前属性面板，便于查看状态或立即解除锁定。
  selectNode(node.id);
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `${node.locked ? '锁定' : '解锁'}${getProjectHistoryNodeSubject(node)} ${node.name}` });
  return true;
}

function getNodeVisibleCondition(node) {
  const value = String(node?.visibleCondition ?? 'true').trim();
  return value || 'true';
}

function getNodeDisabledCondition(node) {
  if (node?.type !== '按钮') return 'false';
  const value = String(node.disabledCondition ?? '').trim();
  // 兼容此前已写入的“禁用状态”布尔值，后续所有修改都转为条件表达式。
  return value || (node.disabled ? 'true' : 'false');
}

function isButtonNodeDisabledInEditor(node) {
  // 条件体需要运行时变量求值，编辑器仅将明确 true 预览为禁用。
  return node?.type === '按钮' && getNodeDisabledCondition(node) === 'true';
}

function isNodeVisibleInEditor(node) {
  // 条件体尚未执行运行时变量求值；只有明确 false 才在编辑器预览中隐藏。
  return getNodeVisibleCondition(node) !== 'false';
}

function syncVisibleCondition(node) {
  const expression = getNodeVisibleCondition(node);
  const mode = expression === 'true' || expression === 'false' ? expression : 'condition';
  elements.visibleConditionMode.value = mode;
  elements.visibleConditionMode.disabled = !node;
  elements.openConditionEditor.hidden = mode !== 'condition';
  elements.openConditionEditor.disabled = !node;
  if (mode === 'condition') elements.openConditionEditor.textContent = `ƒx ${expression}`;
}

function syncDisabledCondition(node) {
  const expression = getNodeDisabledCondition(node);
  const mode = expression === 'true' || expression === 'false' ? expression : 'condition';
  elements.disabledConditionMode.value = mode;
  elements.disabledConditionMode.disabled = node?.type !== '按钮';
  elements.openDisabledConditionEditor.hidden = mode !== 'condition';
  elements.openDisabledConditionEditor.disabled = node?.type !== '按钮';
  if (mode === 'condition') elements.openDisabledConditionEditor.textContent = `ƒx ${expression}`;
}

function openSelectedNodeConditionEditor(target = 'visible') {
  if (!activeNodeId) return;
  const node = getNode(activeNodeId);
  if (!node) return;
  if (target === 'disabled' && node.type !== '按钮') return;
  const existing = target === 'disabled' ? getNodeDisabledCondition(node) : getNodeVisibleCondition(node);
  // [DIY修复-条件体历史] 草稿打开与输入不进历史；只在条件编辑器确认回调真正写入节点时提交。
  const historyBefore = captureProjectHistorySnapshot();
  conditionEditorController.open({
    expression: existing === 'true' || existing === 'false' ? '' : existing,
    onApply: (expression) => {
      if (target === 'disabled') node.disabledCondition = expression || 'false';
      else node.visibleCondition = expression || 'true';
      renderSceneNodes();
      syncVisibleCondition(node);
      syncDisabledCondition(node);
      recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `修改${getProjectHistoryNodeSubject(node)}条件 ${node.name}` });
    },
  });
}

function selectNode(nodeId) {
  const node = nodeId == null ? null : getNode(nodeId);
  if (!node) {
    activeNodeId = null;
    sceneManager.setActiveNodeId(null);
    document.querySelectorAll('[data-node-id]').forEach((element) => element.classList.remove('is-selected'));
    syncFontResizeHandles();
    elements.selectedName.textContent = '未选中节点';
    elements.selectedType.textContent = 'Scene 节点';
    elements.nodeName.value = '';
    elements.positionX.value = '';
    elements.positionY.value = '';
    elements.nodeWidth.value = '';
    elements.nodeHeight.value = '';
    syncButtonActionSummary(null);
    elements.imageAspectToggle.hidden = true;
    elements.imageAspectRatioLocked.checked = true;
    syncVisibleCondition(null);
    syncNodePropertySections(null);
    syncNodeLockToggle(null);
    syncSelectedButtonEdit(null);
    syncButtonNodeProperties(null);
    syncFontNodeProperties(null);
    elements.statusCoordinate.textContent = '—';
    void renderDDImagePreview(null);
    return;
  }
  activeNodeId = node.id;
  sceneManager.setActiveNodeId(node.id);
  // [DIY新增-画布选中展开图层] 画布、历史恢复或快捷键选中隐藏在文件夹内的节点时，
  // 自动展开全部父文件夹，和 PS 的图层定位一致；expanded 是导航状态，不进入工程历史。
  if (layerTreeState.expandAncestorFolders(node.id)) renderLayerList();
  document.querySelectorAll('[data-node-id]').forEach((element) => {
    element.classList.toggle('is-selected', element.dataset.nodeId === node.id);
  });
  syncFontResizeHandles();

  elements.selectedName.textContent = node.name;
  elements.selectedType.textContent = `${node.type} · Scene 节点`;
  elements.nodeName.value = node.name;
  elements.positionX.value = node.x;
  elements.positionY.value = node.y;
  const displaySize = getNodeDisplaySize(node);
  elements.nodeWidth.value = displaySize.width;
  elements.nodeHeight.value = displaySize.height;
  syncButtonActionSummary(node);
  elements.imageAspectToggle.hidden = node.type !== '图片';
  elements.imageAspectRatioLocked.checked = node.aspectRatioLocked !== false;
  syncVisibleCondition(node);
  syncNodePropertySections(node);
  syncNodeLockToggle(node);
  syncSelectedButtonEdit(node);
  syncButtonNodeProperties(node);
  syncFontNodeProperties(node);
  elements.statusCoordinate.textContent = `${node.x}, ${node.y}`;
  void renderDDImagePreview(node);
}

function setResourceState({ ready, message, detail }) {
  elements.resourceStatus.textContent = message;
  elements.resourceBindingDetail.textContent = detail;
  elements.resourceStatusDot.classList.toggle('is-error', !ready);
}

function updateBindingChoices() {
  elements.selectedXmlFile.textContent = pendingBinding.resourcesXmlHandle?.name ?? pendingBinding.resourcesXmlFile?.name ?? '尚未选择';
  elements.selectedImagesDirectory.textContent = pendingBinding.imagesDirectoryHandle?.name ?? pendingBinding.imagesDirectoryName ?? '尚未选择';
  elements.reloadBoundResources.disabled = !hasPendingBinding();
}

function hasPendingBinding() {
  return Boolean(
    (pendingBinding.resourcesXmlHandle || pendingBinding.resourcesXmlFile)
    && (pendingBinding.imagesDirectoryHandle || pendingBinding.imagesFiles?.length),
  );
}

function showResourceDialog(message) {
  elements.resourceDialogMessage.textContent = message;
  updateBindingChoices();
  if (!elements.resourceDialog.open) elements.resourceDialog.showModal();
}

async function ensureReadPermission(handle, requestPermission) {
  if (!handle) return false;
  if (typeof handle.queryPermission !== 'function') return true;
  const options = { mode: 'read' };
  const current = await handle.queryPermission(options);
  if (current === 'granted') return true;
  return requestPermission && (await handle.requestPermission(options)) === 'granted';
}

// 为本地资源读取设置明确上限；迟到的旧扫描会通过 sequence 被忽略，不能覆盖新的检查结果。
async function waitForResourceCheck(promise, timeoutMs = resourceCheckTimeoutMs) {
  let timeoutId = null;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timeoutId = window.setTimeout(() => {
          reject(new Error('本地资源检查超时，请点击“重新检查”或重新选择 resources.xml 与 images 文件夹。'));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  }
}

async function checkBoundResources({ requestPermission = false, warn = true } = {}) {
  const checkSequence = ++resourceCheckSequence;
  boundResources = null;
  setResourceState({ ready: false, message: '本地资源：检查中…', detail: '正在读取 resources.xml 与 images…' });

  try {
    // 权限查询也可能因失效的持久目录句柄而不返回；超时必须覆盖整个检查链。
    const resources = await waitForResourceCheck((async () => {
      if (!hasPendingBinding()) {
        throw new Error('请选择 resources.xml 和 images 文件夹。');
      }
      const hasXmlPermission = await ensureReadPermission(pendingBinding.resourcesXmlHandle ?? pendingBinding.resourcesXmlFile, requestPermission);
      const hasImagesPermission = await ensureReadPermission(pendingBinding.imagesDirectoryHandle ?? pendingBinding.imagesFiles?.[0], requestPermission);
      if (!hasXmlPermission || !hasImagesPermission) {
        throw new Error('尚未授予读取本地资源的权限，请重新选择并确认。');
      }
      return loadBoundResources(pendingBinding);
    })());
    // 用户已经发起新的检查时，旧目录枚举即使迟到完成也不能改写新状态。
    if (checkSequence !== resourceCheckSequence) return false;
    boundResources = resources;
    if (pendingBinding.resourcesXmlHandle && pendingBinding.imagesDirectoryHandle) {
      await saveResourceBinding(pendingBinding);
    }
    setResourceState({
      ready: true,
      message: '本地资源：已绑定',
      detail: `resources.xml 与 images 已就绪 · ${boundResources.manifest.size} 个资源定义`,
    });
    await refreshSceneDDImages();
    // 读取工程前遇到原生贴图时，会停在资源绑定窗口；绑定成功后才继续替换工程。
    const shouldResumePendingProject = pendingProjectNeedsNativeResources && pendingProjectFile;
    if (elements.resourceDialog.open) elements.resourceDialog.close();
    if (shouldResumePendingProject) {
      pendingProjectNeedsNativeResources = false;
      void requestProjectLoad(pendingProjectFile);
    }
    return true;
  } catch (error) {
    if (checkSequence !== resourceCheckSequence) return false;
    setResourceState({ ready: false, message: '本地资源：未绑定', detail: error.message });
    // 原生贴图不可用时必须给出重新选择入口，不能悄悄停在未绑定状态。
    if (warn) {
      showResourceDialog('请同时选择 resources.xml 和 images 文件夹；两者齐全后才能显示 DDImage 预览。');
    }
    return false;
  } finally {
    // 被后续检查替代的旧任务绝不重绘资源栏，避免“旧扫描完成后界面闪回”。
    if (checkSequence !== resourceCheckSequence) return;
    renderResourceRoot();
    void renderDDImagePreview(getNode(activeNodeId));
  }
}

// 左下角的显式操作既会尝试重检，也保证失败后仍能重新选择资源，不受“暂不提醒”影响。
async function recheckResourcesFromUser() {
  const loaded = await checkBoundResources({ requestPermission: true, warn: false });
  if (!loaded) {
    showResourceDialog('未能读取已保存的本地资源。请重新选择 resources.xml 与 images 文件夹后再加载。');
  }
}

async function restoreSavedResourceBinding() {
  try {
    const savedBinding = await loadSavedResourceBinding();
    if (savedBinding?.resourcesXmlHandle && savedBinding?.imagesDirectoryHandle) {
      pendingBinding = savedBinding;
    }
  } catch {
    // Browser may deny persisted file handles; opening the selector is the safe fallback.
  }
  updateBindingChoices();
  await checkBoundResources({ warn: true });
}

async function chooseResourcesXml() {
  if (!window.showOpenFilePicker) {
    elements.xmlFileInput.click();
    return;
  }
  try {
    const [handle] = await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: 'resources.xml', accept: { 'application/xml': ['.xml'], 'text/xml': ['.xml'] } }],
    });
    pendingBinding = { ...pendingBinding, resourcesXmlHandle: handle, resourcesXmlFile: null };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  }
}

async function chooseImagesDirectory() {
  if (!window.showDirectoryPicker) {
    elements.imagesDirectoryInput.click();
    return;
  }
  try {
    const handle = await window.showDirectoryPicker({ mode: 'read' });
    pendingBinding = { ...pendingBinding, imagesDirectoryHandle: handle, imagesFiles: null, imagesDirectoryName: null };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  }
}

function insertDroppedImage({ resourceId, point, previewUrl, dimensions, customAsset, resource }) {
  const catalogEntry = resource ? ddImageCatalog.find((entry) => entry.name === resource.id) : null;
  const position = snapNodePosition({
    x: point.x,
    y: point.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  const node = sceneState.addImageNode({
    name: customAsset?.name ?? resource.id.replace(/^IMAGE_/, ''),
    ddImage: customAsset?.id ?? catalogEntry?.address ?? resource.id,
    x: position.x,
    y: position.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  const shapeAsset = shapeAssetLibrary.get(String(resourceId));
  if (shapeAsset) {
    // 画布实例保存形状定义，而不是资源卡临时 Object URL；读取工程后也可直接重建 SVG。
    node.shapeDefinition = structuredClone(shapeAsset.definition);
    node.shapePreviewUrl = createShapeNodePreviewSource(node.shapeDefinition);
    node.previewUrl = null;
    node.aspectRatioLocked = false;
  } else {
    node.previewUrl = previewUrl;
  }
  renderSceneNodes();
  selectNode(node.id);
}

async function addDroppedImage(resourceId, event, sourceItem = null) {
  // [DIY新增-原生/自定义贴图历史基线] 资源缩略图加载可能异步，必须在等待前保存独立工程状态。
  const historyBefore = captureProjectHistorySnapshot();
  const point = pointerToScene(event);
  const customAsset = customAssetLibrary.get(resourceId);
  const shapeAsset = shapeAssetLibrary.get(resourceId);
  const localAsset = customAsset ?? shapeAsset;
  const resource = boundResources?.manifest.get(resourceId) ?? null;
  if (!localAsset && !resource) return;

  // 用户已经看见并拖动的缩略图可直接作为画布图片，避免二次异步读取造成“放下后才出现”。
  const sourceImage = sourceItem?.querySelector('img');
  if (sourceImage?.currentSrc && sourceImage.naturalWidth > 0 && sourceImage.naturalHeight > 0) {
    insertDroppedImage({
      resourceId,
      point,
      previewUrl: sourceImage.currentSrc,
      dimensions: { width: sourceImage.naturalWidth, height: sourceImage.naturalHeight },
      customAsset: localAsset,
      resource,
    });
    // [DIY新增-贴图节点历史提交] 同步创建路径也显式提交；事件控制器重复提交会由快照相等检查自动忽略。
    recordProjectHistoryFromSnapshot(historyBefore, event);
    return;
  }

  const preview = localAsset
    ? { objectUrl: localAsset.objectUrl, isCustom: true }
    : await loadPreviewForResource(resource, boundResources.binding);
  if (!preview) return;
  const dimensions = await readImageDimensions(preview.objectUrl);
  if (!dimensions) {
    if (!preview.isCustom) URL.revokeObjectURL(preview.objectUrl);
    return;
  }
  insertDroppedImage({ resourceId, point, previewUrl: preview.objectUrl, dimensions, customAsset: localAsset, resource });
  if (!preview.isCustom) sceneImageUrls.add(preview.objectUrl);
  // [DIY新增-异步贴图节点历史提交] 等待缩略图和尺寸读取完成后，按实际新增结果记录一次历史。
  recordProjectHistoryFromSnapshot(historyBefore, event);
}

// 画布实例必须拥有自己的图片 URL。左侧按钮资源被删除时会回收自己的 Object URL，
// 因此不能把同一个 URL 直接塞进 Scene 快照，否则已放入画布的实例也会丢失贴图。
async function copyImageForSceneInstance(image) {
  if (!image?.objectUrl) return null;
  try {
    const response = await fetch(image.objectUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    return {
      ...image,
      objectUrl: URL.createObjectURL(blob),
      // Scene 生命周期独立于资源库；不允许资源库在删除模板时回收这份 URL。
      ownsObjectUrl: false,
    };
  } catch {
    return null;
  }
}

async function createButtonSceneSnapshot(component, { baseWidth, baseHeight }) {
  const snapshot = structuredClone(component);
  for (const state of buttonImageStates) {
    const image = component.images?.[state];
    if (!image?.objectUrl) continue;
    const sceneImage = await copyImageForSceneInstance(image);
    if (!sceneImage) return null;
    snapshot.images[state] = sceneImage;
  }
  snapshot.children = await Promise.all((component.children ?? []).map(async (child) => {
    // 停用旧浅拷贝：if (!child.image?.objectUrl) return child;
    if (!child.image?.objectUrl) return structuredClone(child);
    const sceneImage = await copyImageForSceneInstance(child.image);
    if (!sceneImage) return null;
    // 不用模板 child 覆盖深拷贝后的子图层，防止 style 等对象重新共享。
    // 停用旧浅拷贝：return { ...child, image: sceneImage };
    return { ...structuredClone(child), image: sceneImage };
  }));
  if (snapshot.children.some((child) => child === null)) return null;
  snapshot.baseWidth = baseWidth;
  snapshot.baseHeight = baseHeight;
  return snapshot;
}

// 按钮控件从资源栏拖入时，创建完全独立的场景快照；删除或编辑左侧模板不会影响实例。
async function addDroppedButton(componentId, event) {
  // [DIY新增-异步按钮节点历史基线] 贴图 URL 复制可能异步，使用指针事件之前的快照作为唯一事务起点。
  const historyBefore = captureProjectHistorySnapshot();
  const component = buttonComponentLibrary.get(componentId);
  const defaultImage = component?.images.default;
  const defaultText = component?.texts?.default;
  if (!component || (!defaultImage && !defaultText)) return;

  /* 停用：拖入时另写图片/文字尺寸初始化，与按钮编辑器的文字度量不同。
  let dimensions;
  if (defaultImage?.objectUrl) {
    dimensions = await readImageDimensions(defaultImage.objectUrl);
    if (!dimensions) return;
  } else {
    // 纯文字按钮没有位图基准尺寸，用当前字体样式生成稳定的初始画布范围。
    const fontSize = Math.max(1, Number(defaultText?.style?.size) || 36);
    const textLength = Math.max(1, String(defaultText?.text ?? '').length);
    dimensions = {
      width: Math.max(80, Math.ceil(textLength * fontSize * 1.25 + 24)),
      height: Math.max(48, Math.ceil(fontSize * 1.45 + 18)),
    };
  }
  */
  const dimensions = component.baseWidth > 0 && component.baseHeight > 0
    ? { width: component.baseWidth, height: component.baseHeight }
    : await resolveButtonDesignSize(component, readImageDimensions, measureButtonStateTextForPreview);
  if (!dimensions) return;
  const point = pointerToScene(event);
  const position = snapNodePosition({
    x: point.x,
    y: point.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  const componentSnapshot = await createButtonSceneSnapshot(component, {
    baseWidth: dimensions.width,
    baseHeight: dimensions.height,
  });
  if (!componentSnapshot) return;
  const node = sceneState.addButtonNode({
    name: component.name,
    componentId: component.id,
    // 节点保存独立快照，之后即使左侧模板被编辑或删除也不会受影响。
    componentSnapshot,
    x: position.x,
    y: position.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  renderSceneNodes();
  selectNode(node.id);
  // [DIY新增-异步按钮节点历史提交] 按钮完整快照创建成功后才记为一次新增。
  recordProjectHistoryFromSnapshot(historyBefore, event);
}

function measureFontComponent(component) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const { style } = component;
  context.font = `${style.italic ? 'italic ' : ''}${style.weight} ${style.size}px "${style.family}"`;
  const lines = String(component.text ?? '').split(/\r?\n/);
  const widestLine = lines.reduce((widest, line) => (
    context.measureText(line).width > context.measureText(widest).width ? line : widest
  ), '');
  const metrics = context.measureText(widestLine);
  const textHeight = Math.max(style.size, (metrics.actualBoundingBoxAscent || style.size) + (metrics.actualBoundingBoxDescent || 0));
  const strokePadding = style.strokeEnabled ? style.strokeWidth * 2 : 0;
  const shadowPadding = style.shadowEnabled ? Math.max(Math.abs(style.shadowX), Math.abs(style.shadowY)) + style.shadowBlur : 0;
  return {
    width: Math.max(20, Math.ceil(metrics.width + strokePadding + shadowPadding + 8)),
    height: Math.max(20, Math.ceil(textHeight * Math.max(1, lines.length) + strokePadding + shadowPadding + 8)),
  };
}

// 字体控件拖入后创建独立文字节点，节点保存当时的控件样式快照。
function addDroppedFont(componentId, event) {
  const historyBefore = captureProjectHistorySnapshot();
  const component = fontComponentLibrary.get(componentId);
  if (!component) return;
  const dimensions = measureFontComponent(component);
  const point = pointerToScene(event);
  const position = snapNodePosition({ x: point.x, y: point.y, width: dimensions.width, height: dimensions.height });
  const node = sceneState.addFontNode({
    name: component.name,
    componentId: component.id,
    componentSnapshot: component,
    x: position.x,
    y: position.y,
    width: dimensions.width,
    height: dimensions.height,
  });
  renderSceneNodes();
  selectNode(node.id);
  recordProjectHistoryFromSnapshot(historyBefore, event);
}

function pointerToScene(event) {
  const box = elements.sceneFrame.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * 800,
    y: ((event.clientY - box.top) / box.height) * 600,
  };
}

function readImageDimensions(objectUrl) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve(null);
    image.src = objectUrl;
  });
}

function pointerIsOverScene(event) {
  const box = elements.sceneFrame.getBoundingClientRect();
  return event.clientX >= box.left && event.clientX <= box.right
    && event.clientY >= box.top && event.clientY <= box.bottom;
}

function snapNodePosition({ x, y, width, height, excludeNodeId = null }) {
  const snappedX = canvasPreferences.snap(x);
  const snappedY = canvasPreferences.snap(y);
  if (!canvasPreferences.controlSnapEnabled) return { x: snappedX, y: snappedY, guides: { x: null, y: null } };

  return controlAlignmentSnapper.align({
    x: snappedX,
    y: snappedY,
    width,
    height,
    nodes: sceneState.nodes.map((node) => ({ ...node, ...getNodeDisplaySize(node) })),
    excludeNodeId,
    // 控件对齐只在接近已有控件的对齐线时触发，避免远距离跳动。
    threshold: Math.min(12, Math.max(4, canvasPreferences.gridSize / 4)),
  });
}

function deleteCanvasNode(nodeId) {
  const historyBefore = captureProjectHistorySnapshot();
  const removed = sceneState.removeNode(nodeId);
  if (!removed) return false;
  clearAlignmentGuides();
  activeNodeId = sceneState.nodes[0]?.id ?? null;
  renderSceneNodes();
  selectNode(activeNodeId);
  // [DIY修复-节点删除显式历史] Delete 键、图层操作或后续按钮入口都共用此路径，不能依赖外层事件是否被拦截。
  recordProjectHistoryFromSnapshot(historyBefore);
  return true;
}

function copySelectedCanvasNode() {
  const node = getNode(activeNodeId);
  if (!node) return false;
  canvasClipboard = { ...node };
  return true;
}

function pasteCanvasNode() {
  const historyBefore = captureProjectHistorySnapshot();
  const node = sceneState.pasteNode(canvasClipboard);
  if (!node) return false;
  renderSceneNodes();
  selectNode(node.id);
  recordProjectHistoryFromSnapshot(historyBefore);
  return true;
}

// [DIY调整-图层快捷键同父级排序] + / - 只移动当前节点在直接父级中的位置。
function changeSelectedLayerOrder(delta) {
  const historyBefore = captureProjectHistorySnapshot();
  if (!activeNodeId || !layerTreeState.moveNodeInParent(activeNodeId, delta)) return false;
  renderSceneNodes();
  selectNode(activeNodeId);
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `调整图层 ${getNode(activeNodeId)?.name || ''}`.trim() });
  return true;
}

function clearAlignmentGuides() {
  elements.alignmentGuides.hidden = true;
  elements.alignmentGuideX.hidden = true;
  elements.alignmentGuideY.hidden = true;
  elements.sceneCards.querySelectorAll('.is-alignment-target').forEach((element) => element.classList.remove('is-alignment-target'));
}

function renderAlignmentGuides(guides, movingNode) {
  clearAlignmentGuides();
  const guideEntries = [
    { axis: 'x', guide: guides?.x, element: elements.alignmentGuideX },
    { axis: 'y', guide: guides?.y, element: elements.alignmentGuideY },
  ];
  let hasGuide = false;

  guideEntries.forEach(({ axis, guide, element }) => {
    if (!guide) return;
    const target = getNode(guide.candidate.id);
    if (!target) return;
    const movingStart = axis === 'x' ? movingNode.y : movingNode.x;
    const movingSize = axis === 'x' ? movingNode.height : movingNode.width;
    const guideStart = Math.min(movingStart, guide.candidate.crossStart);
    const guideEnd = Math.max(movingStart + movingSize, guide.candidate.crossStart + guide.candidate.crossSize);
    element.hidden = false;
    if (axis === 'x') {
      element.style.left = `${guide.position / 8}%`;
      element.style.top = `${guideStart / 6}%`;
      element.style.height = `${(guideEnd - guideStart) / 6}%`;
    } else {
      element.style.left = `${guideStart / 8}%`;
      element.style.top = `${guide.position / 6}%`;
      element.style.width = `${(guideEnd - guideStart) / 8}%`;
    }
    elements.sceneCards.querySelector(`[data-node-id="${guide.candidate.id}"]`)?.classList.add('is-alignment-target');
    hasGuide = true;
  });

  elements.alignmentGuides.hidden = !hasGuide;
}

function makeResourceDragPreview(resourceItem) {
  const preview = document.createElement('div');
  preview.className = 'pointer-drag-preview';
  const sourceImage = resourceItem.querySelector('img');
  if (sourceImage?.src) {
    const image = document.createElement('img');
    image.src = sourceImage.src;
    image.alt = '';
    preview.append(image);
  }
  document.body.append(preview);
  return preview;
}

function updateResourceDragPreview(event) {
  if (!resourceDrag?.preview) return;
  resourceDrag.preview.style.left = `${event.clientX}px`;
  resourceDrag.preview.style.top = `${event.clientY}px`;
}

function clearResourceDrag() {
  resourceDrag?.preview?.remove();
  document.body.classList.remove('is-resource-dragging');
  elements.sceneFrame.classList.remove('is-drop-target');
  elements.assetList.querySelectorAll('[data-resource-id], [data-button-component-id], [data-font-component-id]').forEach((item) => item.classList.remove('selected', 'is-dragging'));
  resourceDrag = null;
}

function moveCanvasNode(event) {
  if (!canvasMove || canvasMove.pointerId !== event.pointerId) return;
  const node = getNode(canvasMove.nodeId);
  const point = pointerToScene(event);
  // 与图像编辑器一致：数据坐标不受画布边界约束，画布自身 overflow:hidden 负责裁剪。
  const position = snapNodePosition({
    x: point.x - canvasMove.offsetX,
    y: point.y - canvasMove.offsetY,
    ...getNodeDisplaySize(node),
    excludeNodeId: node.id,
  });
  const { x, y } = position;
  canvasMove.moved = true;
  node.x = x;
  node.y = y;
  canvasMove.element.style.left = `${x / 8}%`;
  canvasMove.element.style.top = `${y / 6}%`;
  elements.positionX.value = x;
  elements.positionY.value = y;
  elements.statusCoordinate.textContent = `${x}, ${y}`;
  renderAlignmentGuides(position.guides, node);
}

function moveFontResize(event) {
  if (!fontResize || fontResize.pointerId !== event.pointerId) return;
  const node = getNode(fontResize.nodeId);
  const isShape = isShapeNode(node);
  if (!node || (node.type !== '文字' && !isShape)) return;

  const point = pointerToScene(event);
  const deltaX = point.x - fontResize.startPoint.x;
  const deltaY = point.y - fontResize.startPoint.y;
  let left = fontResize.startX;
  let top = fontResize.startY;
  let right = fontResize.startX + fontResize.startWidth;
  let bottom = fontResize.startY + fontResize.startHeight;
  const handle = fontResize.handle;

  // 八方向控制点以对侧边缘为锚点；此前形状错误地改了右/下边界，导致西/北控制点失效。
  if (handle.includes('w')) left += deltaX;
  if (handle.includes('e')) right += deltaX;
  if (handle.includes('n')) top += deltaY;
  if (handle.includes('s')) bottom += deltaY;

  // 保留最小可见编辑范围；坐标仍允许超出 800×600，画布负责裁剪。
  const minWidth = isShape ? 1 : 20;
  const minHeight = isShape ? 1 : 20;
  if (right - left < minWidth) {
    if (handle.includes('w')) left = right - minWidth;
    else right = left + minWidth;
  }
  if (bottom - top < minHeight) {
    if (handle.includes('n')) top = bottom - minHeight;
    else bottom = top + minHeight;
  }

  node.x = left;
  node.y = top;
  const displayWidth = Math.round(right - left);
  const displayHeight = Math.round(bottom - top);
  if (isShape) {
    node.width = displayWidth;
    node.height = displayHeight;
    node.scaleX = 1;
    node.scaleY = 1;
  } else {
    node.width = displayWidth;
    node.height = displayHeight;
  }
  fontResize.element.style.left = `${node.x / 8}%`;
  fontResize.element.style.top = `${node.y / 6}%`;
  fontResize.element.style.width = `${displayWidth / 8}%`;
  fontResize.element.style.height = `${displayHeight / 6}%`;
  elements.positionX.value = node.x;
  elements.positionY.value = node.y;
  elements.nodeWidth.value = displayWidth;
  elements.nodeHeight.value = displayHeight;
  elements.statusCoordinate.textContent = `${node.x}, ${node.y}`;
  if (node.type === '文字') syncFontNodeTextLayout();
}

function closeCanvasDropdowns() {
  elements.gridMenu.removeAttribute('open');
  elements.snapMenu.removeAttribute('open');
  // [DIY修复-Scenes 菜单收起] 显式控制弹层，不能通过 details.open 修改菜单状态。
  sceneMenuController?.close();
}

function readSceneGeometryInput(input, { minimum = null, integer = false } = {}) {
  const value = input.value.trim();
  if (!value) return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  const normalized = integer ? Math.round(numeric) : numeric;
  return minimum === null ? normalized : Math.max(minimum, normalized);
}

function updateSelectedNodeGeometryFromInputs(changedField, { restoreInvalidValues = false } = {}) {
  if (!activeNodeId) return;
  const node = getNode(activeNodeId);
  if (!node) return;
  const next = {
    x: readSceneGeometryInput(elements.positionX),
    y: readSceneGeometryInput(elements.positionY),
    width: readSceneGeometryInput(elements.nodeWidth, { minimum: 1, integer: true }),
    height: readSceneGeometryInput(elements.nodeHeight, { minimum: 1, integer: true }),
  };
  const displayed = getNodeDisplaySize(node);
  let changed = (next.x !== null && node.x !== next.x) || (next.y !== null && node.y !== next.y);
  if (node.type === '图片') {
    if (isShapeNode(node)) {
      if (changedField === 'width' && next.width !== null && displayed.width !== next.width) {
        node.width = next.width;
        changed = true;
      } else if (changedField === 'height' && next.height !== null && displayed.height !== next.height) {
        node.height = next.height;
        changed = true;
      }
      node.scaleX = 1;
      node.scaleY = 1;
    } else {
    const baseWidth = Math.max(1, Number(node.width) || 1);
    const baseHeight = Math.max(1, Number(node.height) || 1);
    const aspectRatioLocked = node.aspectRatioLocked !== false;
    if (changedField === 'width' && next.width !== null && displayed.width !== next.width) {
      const scale = next.width / baseWidth;
      node.scaleX = scale;
      if (aspectRatioLocked) node.scaleY = scale;
      else node.scaleY = getImageNodeScale(node, 'y');
      changed = true;
    } else if (changedField === 'height' && next.height !== null && displayed.height !== next.height) {
      const scale = next.height / baseHeight;
      node.scaleY = scale;
      if (aspectRatioLocked) node.scaleX = scale;
      else node.scaleX = getImageNodeScale(node, 'x');
      changed = true;
    }
    }
  } else if (node.type !== '按钮') {
    changed ||= (next.width !== null && node.width !== next.width) || (next.height !== null && node.height !== next.height);
  }
  if (!changed) {
    if (restoreInvalidValues) selectNode(node.id);
    return;
  }
  // 锁定只限制画布直接操作；属性栏仍可精确调整位置与允许调整尺寸的节点。
  if (next.x !== null) node.x = next.x;
  if (next.y !== null) node.y = next.y;
  if (node.type !== '图片' && node.type !== '按钮') {
    if (next.width !== null) node.width = next.width;
    if (next.height !== null) node.height = next.height;
  }
  renderSceneNodes();
  selectNode(node.id);
}

function getArrowKeyOffset(event) {
  switch (event.key) {
    case 'ArrowLeft': return { x: -1, y: 0 };
    case 'ArrowRight': return { x: 1, y: 0 };
    case 'ArrowUp': return { x: 0, y: -1 };
    case 'ArrowDown': return { x: 0, y: 1 };
    default: return null;
  }
}

function isKeyboardNudgeInputTarget(target) {
  const tagName = String(target?.tagName || '').toLowerCase();
  return ['input', 'textarea', 'select'].includes(tagName) || Boolean(target?.isContentEditable);
}

function syncButtonChildImageGeometryFields(child) {
  if (!child || child.id !== activeButtonChildImageId) return;
  elements.buttonChildX.value = String(child.x);
  elements.buttonChildY.value = String(child.y);
  elements.buttonChildScaleX.value = String(child.scaleX ?? 1);
  elements.buttonChildScaleY.value = String(child.scaleY ?? 1);
}

function nudgeSelectedButtonChildImage(offset) {
  const editingChildren = activeButtonDraft
    && (!elements.buttonChildManager.hidden || !elements.buttonChildImageEditor.hidden);
  if (!editingChildren) return false;
  const child = buttonChildLayerManager.getSelected();
  if (!child || child.type !== '贴图' || child.locked) return false;
  const updated = buttonChildLayerManager.setGeometry(child.id, {
    x: (Number(child.x) || 0) + offset.x,
    y: (Number(child.y) || 0) + offset.y,
  });
  if (!updated) return false;
  syncButtonChildImageGeometryFields(updated);
  renderButtonLivePreview();
  return true;
}

function nudgeSelectedImageWithArrowKey(event) {
  const offset = getArrowKeyOffset(event);
  if (!offset || event.ctrlKey || event.metaKey || event.altKey || isKeyboardNudgeInputTarget(event.target)) return false;

  // 按钮子控件属于未保存的按钮草稿：这里只更新草稿，不得穿透到工程历史。
  if (nudgeSelectedButtonChildImage(offset)) return true;

  const node = activeNodeId ? getNode(activeNodeId) : null;
  if (!node || node.type !== '图片' || node.locked) return false;
  const historyBefore = captureProjectHistorySnapshot();
  node.x = Math.round((Number(node.x) || 0) + offset.x);
  node.y = Math.round((Number(node.y) || 0) + offset.y);
  renderSceneNodes();
  selectNode(node.id);
  recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `移动贴图 ${node.name}` });
  return true;
}

function updateSelectedNodeName() {
  if (!activeNodeId) return;
  const node = getNode(activeNodeId);
  if (!node) return;
  const attemptedName = elements.nodeName.value.trim();
  const historyBefore = captureProjectHistorySnapshot();
  const result = sceneState.renameNode(node.id, attemptedName);
  if (!result.node) {
    elements.nodeName.value = node.name;
    if (result.error === 'duplicate-name') showProjectFileMessage(`节点名称“${attemptedName || '未命名'}”已存在，请使用其他名称。`);
    if (result.error === 'reserved-search-character') showProjectFileMessage(reservedSearchCharacterMessage);
    return;
  }
  renderSceneNodes();
  selectNode(result.node.id);
  recordProjectHistoryFromSnapshot(historyBefore);
}

function attachEvents() {
  elements.cancelDependencyDelete.addEventListener('click', closeDependencyDeleteDialog);
  elements.dependencyDeleteDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDependencyDeleteDialog();
  });
  elements.confirmDependencyDelete.addEventListener('click', beginDependencyCleanup);
  attachLayerTreeEvents();
  attachSceneManagerEvents();
  document.addEventListener('click', (event) => {
    const toggleLayerNodeLock = event.target.closest('[data-layer-node-lock-toggle]');
    if (toggleLayerNodeLock) {
      toggleSceneNodeLock(toggleLayerNodeLock.dataset.layerNodeLockToggle);
      return;
    }
    const toggleLayerFolder = event.target.closest('[data-layer-folder-toggle]');
    if (toggleLayerFolder) {
      layerTreeState.toggleFolder(toggleLayerFolder.dataset.layerFolderToggle);
      renderLayerList();
      return;
    }
    const renameLayerFolder = event.target.closest('[data-layer-folder-rename]');
    if (renameLayerFolder) {
      editingLayerFolderId = renameLayerFolder.dataset.layerFolderRename;
      renderLayerList();
      return;
    }
    const deleteLayerFolder = event.target.closest('[data-layer-folder-delete]');
    if (deleteLayerFolder) {
      const historyBefore = captureProjectHistorySnapshot();
      const selectedNodeId = activeNodeId;
      const deletedFolderName = findLayerTreeEntryName(deleteLayerFolder.dataset.layerFolderDelete);
      if (layerTreeState.deleteFolder(deleteLayerFolder.dataset.layerFolderDelete)) {
        renderSceneNodes();
        if (selectedNodeId && sceneState.nodes.some((node) => node.id === selectedNodeId)) selectNode(selectedNodeId);
        recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `删除文件夹 ${deletedFolderName || '未命名'}` });
      }
      return;
    }
    const nodeElement = event.target.closest('[data-node-id]');
    const clickedNode = nodeElement ? getNode(nodeElement.dataset.nodeId) : null;
    // 锁定只屏蔽画布中的直接点选；图层树仍必须能选中节点以便查看、解锁或修改属性。
    const clickedOnCanvas = Boolean(nodeElement?.closest('#sceneCards'));
    if (clickedNode && (!clickedOnCanvas || !clickedNode.locked)) selectNode(clickedNode.id);
    variablePanelController.handleClick(event);
    const resourceNavigation = event.target.closest('[data-open-image-folder], [data-open-native-folder], [data-open-custom-folder], [data-open-shape-folder], [data-open-button-folder], [data-open-text-folder], [data-resource-folder]');
    if (resourceNavigation) clearAssetSearch();
    if (event.target.closest('[data-open-image-folder]')) renderImageFolder();
    if (event.target.closest('[data-open-native-folder]')) renderNativeImageFolder();
    if (event.target.closest('[data-open-custom-folder]')) renderCustomImageFolder();
    if (event.target.closest('[data-open-shape-folder]')) renderShapeImageFolder();
    if (event.target.closest('[data-open-button-folder]')) renderButtonFolder();
    if (event.target.closest('[data-open-text-folder]')) renderTextFolder();
    const folderButton = event.target.closest('[data-resource-folder]');
    if (folderButton) {
      const folder = folderButton.dataset.resourceFolder;
      if (folder === 'root') renderResourceRoot();
      if (folder === 'images') renderImageFolder();
      if (folder === 'shapes') renderShapeImageFolder();
      if (folder === 'button') renderButtonFolder();
      if (folder === 'text') renderTextFolder();
    }
    if (event.target.closest('[data-import-custom-image]')) {
      elements.customImageInput.value = '';
      elements.customImageInput.click();
    }
    if (event.target.closest('[data-create-shape-asset]')) openShapeEditorDialog();
    const editShapeAsset = event.target.closest('[data-edit-shape-asset]');
    if (editShapeAsset) openShapeEditorDialog(editShapeAsset.dataset.editShapeAsset);
    const deleteShapeAsset = event.target.closest('[data-delete-shape-asset]');
    if (deleteShapeAsset) requestDeleteShapeAsset(deleteShapeAsset.dataset.deleteShapeAsset);
    const deleteCustomAsset = event.target.closest('[data-delete-custom-asset]');
    if (deleteCustomAsset) requestDeleteCustomAsset(deleteCustomAsset.dataset.deleteCustomAsset);
    if (event.target.closest('[data-close-shape-editor]')) {
      editingShapeAssetId = null;
      elements.shapeEditorDialog.close();
    }
    if (event.target.closest('[data-cancel-shape-delete]')) {
      pendingShapeDeleteId = null;
      pendingCustomAssetDeleteId = null;
      elements.shapeDeleteDialog.close();
    }
    if (event.target.closest('[data-confirm-shape-delete]')) confirmPendingAssetDelete();
    if (event.target.closest('[data-close-condition-editor]')) elements.conditionEditorDialog.close();
    if (event.target.closest('[data-close-button-action-editor]')) {
      requestCloseButtonActionEditor();
      return;
    }
    if (event.target.closest('#closeButtonActionVariablePicker')) {
      elements.buttonActionVariablePicker.hidden = true;
      activeButtonActionVariableId = null;
      syncButtonActionInteractionShield();
      return;
    }
    if (event.target.closest('#closeButtonActionLevelPicker')) {
      elements.buttonActionLevelPicker.hidden = true;
      activeButtonActionLevelId = null;
      syncButtonActionInteractionShield();
      return;
    }
    if (event.target.closest('#closeButtonActionPopupPicker')) {
      elements.buttonActionPopupPicker.hidden = true;
      activeButtonActionPopupId = null;
      syncButtonActionInteractionShield();
      return;
    }
    if (event.target.closest('#addButtonAction')) {
      const nextHidden = !elements.buttonActionTypeMenu.hidden;
      elements.buttonActionTypeMenu.hidden = nextHidden;
      elements.addButtonAction.setAttribute('aria-expanded', String(!nextHidden));
      syncButtonActionInteractionShield();
      return;
    }
    const buttonActionType = event.target.closest('[data-button-action-type]');
    if (buttonActionType) {
      const actionType = buttonActionType.dataset.buttonActionType;
      if (!isButtonActionTypeAvailable(actionType)) return;
      const action = createButtonAction(actionType);
      getButtonActionDraft().push(action);
      buttonActionPreviewPage = Math.ceil(getButtonActionDraft().length / buttonActionPreviewPageSize);
      commitButtonActionDraft();
      closeButtonActionTypeMenu();
      // 新增“进入关卡”后立即读取当前会话关卡并打开可搜索选择器，不能留下无参数占位动作。
      if (action.type === '进入关卡') openButtonActionLevelPicker(action.id);
      // 新增“弹出弹窗”后立即打开弹窗搜索器，可选择已有弹窗或先完整新建一个再自动回填。
      if (action.type === '弹出弹窗') openButtonActionPopupPicker(action.id);
    }
    const openActionLevelPicker = event.target.closest('[data-open-button-action-level-picker]');
    if (openActionLevelPicker) {
      openButtonActionLevelPicker(openActionLevelPicker.dataset.openButtonActionLevelPicker);
      return;
    }
    const selectActionLevel = event.target.closest('[data-button-action-level-select]');
    if (selectActionLevel) {
      selectButtonActionLevel(selectActionLevel.dataset.buttonActionLevelSelect);
      return;
    }
    const openActionPopupPicker = event.target.closest('[data-open-button-action-popup-picker]');
    if (openActionPopupPicker) {
      openButtonActionPopupPicker(openActionPopupPicker.dataset.openButtonActionPopupPicker);
      return;
    }
    const selectActionPopup = event.target.closest('[data-button-action-popup-select]');
    if (selectActionPopup) {
      selectButtonActionPopup(selectActionPopup.dataset.buttonActionPopupSelect);
      return;
    }
    const openActionVariablePicker = event.target.closest('[data-open-button-action-variable-picker]');
    if (openActionVariablePicker) {
      openButtonActionVariablePicker(openActionVariablePicker.dataset.openButtonActionVariablePicker);
      return;
    }
    const selectActionVariable = event.target.closest('[data-button-action-variable-select]');
    if (selectActionVariable) {
      selectButtonActionVariable(selectActionVariable.dataset.buttonActionVariableScope, selectActionVariable.dataset.buttonActionVariableSelect);
      return;
    }
    const createActionVariable = event.target.closest('[data-create-button-action-variable]');
    if (createActionVariable) {
      createButtonActionVariable(createActionVariable.dataset.createButtonActionVariable);
      return;
    }
    const boolActionValue = event.target.closest('[data-button-action-bool]');
    if (boolActionValue) {
      const action = getButtonActionSessionAction(boolActionValue.dataset.buttonActionBool);
      if (action) {
        action.value = action.value === 'true' ? 'false' : 'true';
        commitButtonActionDraft();
      }
      return;
    }
    const deleteButtonAction = event.target.closest('[data-delete-button-action]');
    if (deleteButtonAction) {
      const actions = getButtonActionDraft();
      const index = actions.findIndex((action) => action.id === deleteButtonAction.dataset.deleteButtonAction);
      if (index >= 0) {
        if (activeButtonActionLevelId === actions[index].id) {
          activeButtonActionLevelId = null;
          elements.buttonActionLevelPicker.hidden = true;
        }
        actions.splice(index, 1);
        buttonActionPreviewPage = Math.max(1, Math.min(buttonActionPreviewPage, Math.ceil(actions.length / buttonActionPreviewPageSize) || 1));
        commitButtonActionDraft();
      }
      return;
    }
    // [DIY停用-动作排序事件] 原上移/下移草稿交换入口已按固定执行顺序要求移除。
    if (event.target.closest('[data-import-button-picker-custom-image]')) {
      elements.customImageInput.value = '';
      elements.customImageInput.click();
    }
    // [DIY新增-按钮控件制作器] 打开控件制作器或关闭弹窗。
    if (event.target.closest('[data-component-placeholder="按钮"]')) openButtonEditorDialog();
    if (event.target.closest('[data-component-placeholder="文字"]')) openTextEditorDialog();
    if (event.target.closest('[data-close-button-editor]')) {
      if (elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.close();
      elements.buttonEditorDialog.close();
    }
    if (event.target.closest('[data-open-button-child-manager]')) openButtonChildManager();
    if (event.target.closest('[data-close-button-child-manager]')) closeButtonChildManager();
    if (event.target.closest('[data-close-button-child-image-editor]')) closeButtonChildImageEditor();
    if (event.target.closest('[data-close-button-child-text-editor]')) closeButtonChildTextEditor();
    const buttonChildType = event.target.closest('[data-add-button-child]');
    if (buttonChildType) {
      const child = buttonChildLayerManager.add(buttonChildType.dataset.addButtonChild);
      renderButtonChildLayerManager();
      if (child?.type === '贴图') openButtonChildImageEditor(child.id, { pickImage: true });
      if (child?.type === '文字') openButtonChildTextEditor(child.id);
    }
    const buttonChildLayer = event.target.closest('[data-button-child-layer-id]');
    if (buttonChildLayer) {
      const child = buttonChildLayerManager.select(buttonChildLayer.dataset.buttonChildLayerId);
      activeButtonChildImageId = child?.type === '贴图' ? child.id : null;
      activeButtonChildTextId = child?.type === '文字' ? child.id : null;
      buttonPreviewMainNodeInteractive = child?.id === 'button-base';
      if (!buttonPreviewMainNodeInteractive) buttonPreviewInteraction = 'default';
      setButtonChildHighlightVisible(Boolean(activeButtonChildImageId || activeButtonChildTextId));
      renderButtonChildLayerManager();
      renderButtonLivePreview();
    }
    const editButtonChild = event.target.closest('[data-edit-button-child]');
    if (editButtonChild) {
      const child = buttonChildLayerManager.select(editButtonChild.dataset.editButtonChild);
      buttonPreviewMainNodeInteractive = child?.id === 'button-base';
      if (child.type === '贴图') openButtonChildImageEditor(child.id);
      else if (child.type === '文字') openButtonChildTextEditor(child.id);
      else renderButtonChildLayerManager();
    }
    const deleteButtonChild = event.target.closest('[data-delete-button-child]');
    if (deleteButtonChild) {
      buttonChildLayerManager.select(deleteButtonChild.dataset.deleteButtonChild);
      deleteSelectedButtonChild();
    }
    if (event.target.closest('#pickButtonChildImage')) openButtonChildImagePicker();
    if (event.target.closest('#clearButtonChildImage')) {
      if (buttonChildLayerManager.clearImage(activeButtonChildImageId)) renderButtonChildImageEditor();
    }
    if (event.target.closest('[data-close-button-resource-picker]')) elements.buttonResourcePickerDialog.close();
    if (event.target.closest('[data-close-text-editor]')) elements.textEditorDialog.close();
    const clearButtonImage = event.target.closest('[data-clear-button-image]');
    if (clearButtonImage) clearButtonDraftImage(clearButtonImage.dataset.clearButtonImage);
    const editButtonComponent = event.target.closest('[data-edit-button-component]');
    if (editButtonComponent) openButtonEditorDialog(editButtonComponent.dataset.editButtonComponent);
    const deleteButtonComponent = event.target.closest('[data-delete-button-component]');
    if (deleteButtonComponent) requestDeleteButtonComponent(deleteButtonComponent.dataset.deleteButtonComponent);
    const editFontComponent = event.target.closest('[data-edit-font-component]');
    if (editFontComponent) openTextEditorDialog(editFontComponent.dataset.editFontComponent);
    const deleteFontComponent = event.target.closest('[data-delete-font-component]');
    if (deleteFontComponent) requestDeleteFontComponent(deleteFontComponent.dataset.deleteFontComponent);
    if (event.target.closest('[data-cancel-button-delete]')) elements.buttonDeleteDialog.close();
    if (event.target.closest('[data-confirm-button-delete]')) confirmDeleteButtonComponent();
    // 按钮状态贴图只从制作器资源选择器读取，不调用系统文件选择框。
    const buttonImagePicker = event.target.closest('[data-pick-button-image]');
    if (buttonImagePicker) openButtonResourcePicker(buttonImagePicker.dataset.pickButtonImage);
    const buttonTextPicker = event.target.closest('[data-pick-button-text]');
    if (buttonTextPicker) openButtonStateTextEditor(buttonTextPicker.dataset.pickButtonText);
    const followButtonTextFormatButton = event.target.closest('[data-follow-button-text-format]');
    if (followButtonTextFormatButton) followButtonTextFormat(followButtonTextFormatButton.dataset.followButtonTextFormat);
    const buttonPickerTab = event.target.closest('[data-button-picker-tab]');
    if (buttonPickerTab) {
      activeButtonPickerTab = buttonPickerTab.dataset.buttonPickerTab;
      renderButtonResourcePicker();
    }
    const buttonPickerItem = event.target.closest('[data-button-picker-resource]');
    if (buttonPickerItem?._buttonPickerSource) selectButtonResource(buttonPickerItem._buttonPickerSource);
    const viewButton = event.target.closest('[data-resource-view]');
    if (viewButton) {
      resourceViewMode = viewButton.dataset.resourceView;
      if (activeResourceFolder === 'native') renderNativeImageFolder();
      if (activeResourceFolder === 'custom') renderCustomImageFolder();
      if (activeResourceFolder === 'shapes') renderShapeImageFolder();
    }
  });

  elements.layerList.addEventListener('keydown', (event) => {
    if (event.target.closest('[data-layer-node-lock-toggle]')) return;
    const row = event.target.closest('[data-layer-entry-kind="node"]');
    if (!row || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    selectNode(row.dataset.nodeId);
  });
  // [DIY停用-按钮编辑器 null 字段事件] 上一版 13 参数面板已停用，保留旧事件代码作为回滚记录。
  /*
  elements.buttonEditorDialog.addEventListener('change', (event) => {
    const nullableToggle = event.target.closest('[data-null-toggle]');
    if (nullableToggle) syncButtonEditorNullableFields(nullableToggle);
  });
  */

  elements.buttonResourcePickerSearch.addEventListener('input', renderButtonResourcePicker);
  elements.createShapeAsset.addEventListener('click', createShapeAssetFromEditor);
  [
    elements.shapeAssetKind,
    elements.shapeAssetWidth,
    elements.shapeAssetHeight,
    elements.shapeAssetFill,
    elements.shapeAssetOpacity,
    elements.shapeAssetStrokeEnabled,
    elements.shapeAssetStroke,
    elements.shapeAssetStrokeWidth,
    elements.shapeAssetRadius,
  ].forEach((input) => {
    input.addEventListener('input', syncShapeEditorPreview);
    input.addEventListener('change', syncShapeEditorPreview);
  });
  elements.createFontComponent.addEventListener('click', createFontComponentFromEditor);
  elements.readSystemFonts.addEventListener('click', () => {
    // 手动入口必须始终可以重试，方便用户在先前拒绝权限后重新允许。
    void loadSystemFontFamilies();
  });
  elements.nodeReadSystemFonts.addEventListener('click', () => {
    // 不以旧的尝试状态短路；此处应可再次触发浏览器的系统字体权限流程。
    void loadSystemFontFamilies('node');
  });
  elements.nodeLoadCustomFont.addEventListener('click', () => {
    pendingCustomFontTarget = 'node';
    elements.customFontInput.value = '';
    elements.customFontInput.click();
  });
  elements.nodeFontFamily.addEventListener('change', updateSelectedFontNodeFamily);
  [elements.nodeTextContent, elements.nodeTextSize, elements.nodeTextWeight, elements.nodeTextItalic, elements.nodeTextAlign, elements.nodeTextVerticalAlign, elements.nodeTextColor, elements.nodeTextStrokeEnabled, elements.nodeTextStrokeColor, elements.nodeTextStrokeWidth, elements.nodeTextShadowEnabled, elements.nodeTextShadowColor, elements.nodeTextShadowX, elements.nodeTextShadowY, elements.nodeTextShadowBlur].forEach((input) => input.addEventListener('change', updateSelectedFontNodeStyle));
  elements.loadCustomFont.addEventListener('click', () => {
    pendingCustomFontTarget = 'text';
    elements.customFontInput.value = '';
    elements.customFontInput.click();
  });
  /* [DIY停用-普通用户字体目录导入事件] 字体控件不再显示或绑定“加载字体目录”；工程缺失字体弹窗仍使用 customFontDirectoryInput。
  elements.loadCustomFontDirectory.addEventListener('click', () => {
    elements.customFontDirectoryInput.value = '';
    elements.customFontDirectoryInput.click();
  });
  */
  elements.buttonChildReadSystemFonts.addEventListener('click', () => {
    void loadSystemFontFamilies('button-child');
  });
  elements.buttonChildLoadCustomFont.addEventListener('click', () => {
    pendingCustomFontTarget = 'button-child';
    elements.customFontInput.value = '';
    elements.customFontInput.click();
  });
  // [DIY调整-字体控件多选导入事件] 一次把文件选择器返回的全部字体交给批量加载流程。
  elements.customFontInput.addEventListener('change', () => {
    const files = elements.customFontInput.files;
    if (files?.length) void loadCustomFontFiles(files, pendingCustomFontTarget);
  });
  [
    elements.textComponentContent,
    elements.textFontFamily,
    elements.textFontSize,
    elements.textFontWeight,
    elements.textFontItalic,
    elements.textAlign,
    elements.textVerticalAlign,
    elements.textColor,
    elements.textStrokeEnabled,
    elements.textStrokeColor,
    elements.textStrokeWidth,
    elements.textShadowEnabled,
    elements.textShadowColor,
    elements.textShadowX,
    elements.textShadowY,
    elements.textShadowBlur,
  ].forEach((input) => {
    input.addEventListener('input', () => textComponentPreview.render());
    input.addEventListener('change', () => textComponentPreview.render());
  });
  elements.assetSearch.addEventListener('input', () => {
    pinnedButtonComponentId = null;
    assetSearchQuery = elements.assetSearch.value.trim();
    if (variablePanelController.handleSearch()) return;
    if (assetSearchQuery) {
      renderAssetSearchResults();
      return;
    }
    if (activeResourceFolder === 'native') renderNativeImageFolder();
    else if (activeResourceFolder === 'custom') renderCustomImageFolder();
    else if (activeResourceFolder === 'shapes') renderShapeImageFolder();
    else if (activeResourceFolder === 'button') renderButtonFolder();
    else if (activeResourceFolder === 'text') renderTextFolder();
    else if (activeResourceFolder === 'images') renderImageFolder();
    else renderResourceRoot();
  });

  elements.buttonDeleteDialog.addEventListener('close', () => {
    pendingButtonDeleteId = null;
    pendingFontDeleteId = null;
  });

  // [DIY新增-按钮控件创建] 创建后进入左侧按钮资源目录；不触发画布节点创建。
  elements.createButtonComponent.addEventListener('click', createButtonComponentFromDraft);

  elements.buttonPreviewDisabled.addEventListener('change', () => {
    buttonPreviewInteraction = 'default';
    renderButtonLivePreview();
  });
  elements.buttonChildDisabledOnly.addEventListener('change', () => {
    if (buttonChildLayerManager.setDisabledOnly(activeButtonChildImageId, elements.buttonChildDisabledOnly.checked)) renderButtonChildImageEditor();
  });
  elements.buttonChildTextDisabledOnly.addEventListener('change', () => {
    if (buttonChildLayerManager.setDisabledOnly(activeButtonChildTextId, elements.buttonChildTextDisabledOnly.checked)) renderButtonChildTextEditor();
  });
  elements.buttonChildHighlight.addEventListener('change', renderButtonLivePreview);
  [
    [elements.buttonChildX, 'x'],
    [elements.buttonChildY, 'y'],
    [elements.buttonChildScaleX, 'scaleX'],
    [elements.buttonChildScaleY, 'scaleY'],
  ].forEach(([input, field]) => {
    input.addEventListener('input', () => updateButtonChildGeometryFromInputs(field));
    input.addEventListener('change', () => updateButtonChildGeometryFromInputs(field));
  });
  [
    elements.buttonChildTextName,
    elements.buttonChildTextContent,
    elements.buttonChildTextFontFamily,
    elements.buttonChildTextFontSize,
    elements.buttonChildTextFontWeight,
    elements.buttonChildTextItalic,
    elements.buttonChildTextAlign,
    elements.buttonChildTextVerticalAlign,
    elements.buttonChildTextColor,
    elements.buttonChildTextStrokeEnabled,
    elements.buttonChildTextStrokeColor,
    elements.buttonChildTextStrokeWidth,
    elements.buttonChildTextShadowEnabled,
    elements.buttonChildTextShadowColor,
    elements.buttonChildTextShadowX,
    elements.buttonChildTextShadowY,
    elements.buttonChildTextShadowBlur,
  ].forEach((input) => {
    input.addEventListener('input', updateButtonChildTextDefinition);
    input.addEventListener('change', () => {
      updateButtonChildTextDefinition();
      elements.buttonChildTextStrokeFields.hidden = !elements.buttonChildTextStrokeEnabled.checked;
      elements.buttonChildTextShadowFields.hidden = !elements.buttonChildTextShadowEnabled.checked;
    });
  });
  [
    [elements.buttonChildTextX, 'x'],
    [elements.buttonChildTextY, 'y'],
    [elements.buttonChildTextWidth, 'width'],
    [elements.buttonChildTextHeight, 'height'],
  ].forEach(([input, field]) => {
    input.addEventListener('input', () => updateButtonChildTextGeometryFromInputs(field));
    input.addEventListener('change', () => updateButtonChildTextGeometryFromInputs(field));
  });
  // 必须监听整个按钮预览。子贴图在主节点下面时，事件会先落在主节点上；
  // 仍要能拖动图层列表中已选中的子贴图。
  elements.buttonLiveControl.addEventListener('pointerdown', beginButtonChildCanvasDrag);
  elements.buttonLiveControl.addEventListener('pointermove', moveButtonChildCanvasDrag);
  elements.buttonLiveControl.addEventListener('pointerup', finishButtonChildCanvasDrag);
  elements.buttonLiveControl.addEventListener('pointercancel', finishButtonChildCanvasDrag);
  // 图层列表从上到下显示；主节点与子节点都允许调整层级，主节点仅禁止删除。
  elements.buttonChildLayers.addEventListener('dragstart', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (!row) return;
    buttonChildLayerDragId = row.dataset.buttonChildLayerId;
    row.classList.add('is-dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', buttonChildLayerDragId);
  });
  elements.buttonChildLayers.addEventListener('dragover', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (!buttonChildLayerDragId || !row || row.dataset.buttonChildLayerId === buttonChildLayerDragId) return;
    event.preventDefault();
    elements.buttonChildLayers.querySelectorAll('.is-drop-before, .is-drop-after').forEach((entry) => entry.classList.remove('is-drop-before', 'is-drop-after'));
    const beforeTarget = event.clientY < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
    row.classList.add(beforeTarget ? 'is-drop-before' : 'is-drop-after');
    event.dataTransfer.dropEffect = 'move';
  });
  elements.buttonChildLayers.addEventListener('dragleave', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (row && !row.contains(event.relatedTarget)) row.classList.remove('is-drop-before', 'is-drop-after');
  });
  elements.buttonChildLayers.addEventListener('drop', (event) => {
    const row = event.target.closest('.button-child-layer-row');
    if (!buttonChildLayerDragId || !row) return;
    event.preventDefault();
    const beforeTarget = event.clientY < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
    buttonChildLayerManager.moveToVisualPosition(buttonChildLayerDragId, row.dataset.buttonChildLayerId, beforeTarget);
    buttonChildLayerDragId = null;
    renderButtonChildLayerManager();
    renderButtonLivePreview();
  });
  elements.buttonChildLayers.addEventListener('dragend', () => {
    buttonChildLayerDragId = null;
    elements.buttonChildLayers.querySelectorAll('.is-dragging, .is-drop-before, .is-drop-after').forEach((entry) => entry.classList.remove('is-dragging', 'is-drop-before', 'is-drop-after'));
  });
  elements.buttonLiveControl.addEventListener('pointerenter', () => {
    if (elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
    buttonPreviewInteraction = 'hover';
    renderButtonLivePreview();
  });
  elements.buttonLiveControl.addEventListener('pointerleave', () => {
    if (elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
    buttonPreviewInteraction = 'default';
    renderButtonLivePreview();
  });
  elements.buttonLiveControl.addEventListener('pointerdown', (event) => {
    // 子贴图自己的 pointerdown 必须先用于拖拽，不能被按钮的按下态重新渲染打断。
    if (event.target.closest('[data-button-child-id]')) return;
    if (event.button !== 0 || elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
    buttonPreviewInteraction = 'pressed';
    renderButtonLivePreview();
    event.preventDefault();
  });
  elements.buttonLiveControl.addEventListener('pointerup', () => {
    if (elements.buttonPreviewDisabled.checked || !isButtonPreviewInteractionEnabled()) return;
    buttonPreviewInteraction = 'hover';
    renderButtonLivePreview();
  });

  elements.editSelectedButton.addEventListener('click', openSelectedButtonEditor);
  elements.buttonComponentReference.addEventListener('click', revealSelectedNodeSource);

  elements.nodeLockToggle.addEventListener('click', () => {
    if (activeNodeId) toggleSceneNodeLock(activeNodeId);
  });

  [[elements.positionX, 'x'], [elements.positionY, 'y'], [elements.nodeWidth, 'width'], [elements.nodeHeight, 'height']].forEach(([input, field]) => {
    input.addEventListener('input', () => updateSelectedNodeGeometryFromInputs(field));
    input.addEventListener('change', () => updateSelectedNodeGeometryFromInputs(field, { restoreInvalidValues: true }));
  });
  elements.imageAspectRatioLocked.addEventListener('change', () => {
    const node = activeNodeId ? getNode(activeNodeId) : null;
    if (!node || node.type !== '图片') return;
    node.aspectRatioLocked = elements.imageAspectRatioLocked.checked;
  });
  elements.visibleConditionMode.addEventListener('change', () => {
    const node = activeNodeId ? getNode(activeNodeId) : null;
    if (!node) return;
    if (elements.visibleConditionMode.value === 'condition') {
      openSelectedNodeConditionEditor('visible');
      return;
    }
    const historyBefore = captureProjectHistorySnapshot();
    node.visibleCondition = elements.visibleConditionMode.value;
    renderSceneNodes();
    syncVisibleCondition(node);
    recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `修改${getProjectHistoryNodeSubject(node)}条件 ${node.name}` });
  });
  elements.openConditionEditor.addEventListener('click', () => openSelectedNodeConditionEditor('visible'));
  elements.disabledConditionMode.addEventListener('change', () => {
    const node = activeNodeId ? getNode(activeNodeId) : null;
    if (!node || node.type !== '按钮') return;
    if (elements.disabledConditionMode.value === 'condition') {
      openSelectedNodeConditionEditor('disabled');
      return;
    }
    const historyBefore = captureProjectHistorySnapshot();
    node.disabledCondition = elements.disabledConditionMode.value;
    renderSceneNodes();
    syncDisabledCondition(node);
    recordProjectHistoryFromSnapshot(historyBefore, { historyLabel: `修改按钮条件 ${node.name}` });
  });
  elements.openDisabledConditionEditor.addEventListener('click', () => openSelectedNodeConditionEditor('disabled'));
  elements.conditionEditorDialog.addEventListener('close', () => {
    const node = activeNodeId ? getNode(activeNodeId) : null;
    syncVisibleCondition(node);
    syncDisabledCondition(node);
  });
  elements.openButtonActionEditor.addEventListener('click', openSelectedButtonActionEditor);
  elements.buttonActionPreviewList.addEventListener('change', (event) => {
    const sceneSelect = event.target.closest('[data-button-action-scene]');
    if (sceneSelect) {
      const action = getButtonActionSessionAction(sceneSelect.dataset.buttonActionScene);
      if (action) {
        action.sceneId = sceneSelect.value;
        commitButtonActionDraft();
      }
      return;
    }
    const valueInput = event.target.closest('[data-button-action-value]');
    if (!valueInput) return;
    const action = getButtonActionSessionAction(valueInput.dataset.buttonActionValue);
    const entry = getButtonActionVariableEntry(action);
    if (!action || !entry) return;
    action.value = normalizeButtonActionValue(entry, valueInput.value);
    commitButtonActionDraft();
  });
  elements.buttonActionPreviewList.addEventListener('input', (event) => {
    const valueInput = event.target.closest('[data-button-action-value]');
    if (!valueInput) return;
    const action = getButtonActionSessionAction(valueInput.dataset.buttonActionValue);
    if (action) action.value = valueInput.value;
  });
  elements.buttonActionVariableSearch.addEventListener('input', renderButtonActionVariablePicker);
  elements.buttonActionLevelSearch.addEventListener('input', renderButtonActionLevelPicker);
  elements.buttonActionPopupSearch.addEventListener('input', renderButtonActionPopupPicker);
  elements.buttonActionPreviewList.addEventListener('focusout', (event) => {
    const valueInput = event.target.closest('[data-button-action-value]');
    if (!valueInput) return;
    const action = getButtonActionSessionAction(valueInput.dataset.buttonActionValue);
    const entry = getButtonActionVariableEntry(action);
    if (!action || !entry) return;
    action.value = normalizeButtonActionValue(entry, valueInput.value);
    commitButtonActionDraft();
  });
  elements.previousButtonActionPage.addEventListener('click', () => {
    buttonActionPreviewPage -= 1;
    renderButtonActionPreview();
  });
  elements.nextButtonActionPage.addEventListener('click', () => {
    buttonActionPreviewPage += 1;
    renderButtonActionPreview();
  });
  elements.buttonActionEditorDialog.addEventListener('close', () => {
    closeButtonActionIncompleteDialog();
    finishButtonActionEditorSession();
    buttonActionPreviewPage = 1;
    closeButtonActionTypeMenu();
    renderButtonActionPreview();
  });
  elements.buttonActionEditorDialog.addEventListener('cancel', (event) => {
    if (!requestCloseButtonActionEditor()) event.preventDefault();
  });
  elements.cancelButtonActionIncomplete.addEventListener('click', closeButtonActionIncompleteDialog);
  elements.confirmButtonActionIncomplete.addEventListener('click', confirmDiscardIncompleteButtonActions);
  elements.buttonActionIncompleteDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeButtonActionIncompleteDialog();
  });
  elements.nodeName.addEventListener('change', updateSelectedNodeName);

  // [DIY新增-按钮控件草稿回收] 用户取消或按 Escape 关闭弹窗时，释放尚未创建的临时图片 URL。
  elements.buttonEditorDialog.addEventListener('close', () => {
    if (elements.buttonResourcePickerDialog.open) elements.buttonResourcePickerDialog.close();
    if (activeButtonDraft) buttonComponentLibrary.discardDraft(activeButtonDraft);
    activeButtonDraft = null;
    editingButtonComponentId = null;
    editingButtonNodeId = null;
    activeButtonChildImageId = null;
    activeButtonChildTextId = null;
    buttonChildLayerManager.reset(null);
    closeButtonChildManager();
    elements.buttonChildImageEditor.hidden = true;
    elements.buttonChildTextEditor.hidden = true;
    elements.buttonChildHighlight.checked = false;
  });

  elements.buttonResourcePickerDialog.addEventListener('close', () => {
    ++buttonPickerRenderVersion;
    clearButtonResourcePickerPreviews();
    activeButtonPickerState = null;
    elements.buttonResourcePickerDialog.querySelector('.button-resource-picker-tabs').hidden = false;
  });

  elements.textEditorDialog.addEventListener('close', () => {
    // 取消按钮状态文字编辑时不写入草稿；下次普通“新建文字控件”恢复原流程。
    activeButtonTextState = null;
    renderButtonTextFormatFollowActions();
  });

  document.addEventListener('pointerdown', (event) => {
    // [DIY修复-Scenes 指针捕获冲突] 场景弹层与触发按钮内部的 pointerdown 不触发全局菜单关闭。
    if (event.target.closest('.canvas-dropdown, .scene-management-menu, .scene-dropdown')) return;
    closeCanvasDropdowns();
  }, true);

  elements.assetList.addEventListener('pointerdown', (event) => {
    // 资源卡片整体可拖入画布，但编辑／删除必须保留普通点击行为。
    // 文字控件此前遗漏在此，导致按下操作被误判为资源拖拽并吞掉点击。
    if (event.target.closest('[data-edit-button-component], [data-delete-button-component], [data-edit-font-component], [data-delete-font-component], [data-edit-shape-asset], [data-delete-shape-asset], [data-delete-custom-asset]')) return;
    const resourceItem = event.target.closest('[data-resource-id], [data-button-component-id], [data-font-component-id]');
    if (!resourceItem || event.button !== 0) return;
    resourceDrag = {
      kind: resourceItem.dataset.buttonComponentId ? 'button' : (resourceItem.dataset.fontComponentId ? 'font' : 'image'),
      resourceId: resourceItem.dataset.resourceId ?? null,
      componentId: resourceItem.dataset.buttonComponentId ?? null,
      fontComponentId: resourceItem.dataset.fontComponentId ?? null,
      pointerId: event.pointerId,
      source: resourceItem,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      preview: null,
    };
    resourceItem.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  // 自定义贴图区接收资源管理器拖入的图片；仅在该目录中接管原生文件拖放。
  elements.assetList.addEventListener('dragenter', (event) => {
    if (activeResourceFolder !== 'custom' || !hasExternalFiles(event.dataTransfer)) return;
    event.preventDefault();
    elements.assetList.classList.add('is-external-drop-target');
  });
  elements.assetList.addEventListener('dragover', (event) => {
    if (activeResourceFolder !== 'custom' || !hasExternalFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    elements.assetList.classList.add('is-external-drop-target');
  });
  elements.assetList.addEventListener('dragleave', (event) => {
    if (!elements.assetList.contains(event.relatedTarget)) elements.assetList.classList.remove('is-external-drop-target');
  });
  elements.assetList.addEventListener('drop', (event) => {
    elements.assetList.classList.remove('is-external-drop-target');
    if (activeResourceFolder !== 'custom') return;
    event.preventDefault();
    importCustomImageFiles(event.dataTransfer?.files ?? []);
  });
  elements.sceneCards.addEventListener('pointerdown', (event) => {
    const nodeElement = event.target.closest('[data-node-id]');
    if (!nodeElement || event.button !== 0) return;
    closeCanvasDropdowns();
    const node = getNode(nodeElement.dataset.nodeId);
    if (!node || node.locked) return;
    const point = pointerToScene(event);
    const resizeHandle = event.target.closest('[data-font-resize-handle], [data-shape-resize-handle]');
    const isShape = isShapeNode(node);
    if (resizeHandle && (node?.type === '文字' || isShape)) {
      if (node.type === '文字') manuallyResizedFontNodes.add(node);
      fontResize = {
        pointerId: event.pointerId,
        nodeId: node.id,
        element: nodeElement,
        handle: resizeHandle.dataset.fontResizeHandle ?? resizeHandle.dataset.shapeResizeHandle,
        startPoint: point,
        startX: node.x,
        startY: node.y,
        startWidth: getNodeDisplaySize(node).width,
        startHeight: getNodeDisplaySize(node).height,
        historyBefore: captureProjectHistorySnapshot(),
      };
      nodeElement.setPointerCapture(event.pointerId);
      nodeElement.classList.add('is-resizing');
      selectNode(node.id);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    canvasMove = {
      pointerId: event.pointerId,
      nodeId: node.id,
      element: nodeElement,
      offsetX: point.x - node.x,
      offsetY: point.y - node.y,
      moved: false,
      historyBefore: captureProjectHistorySnapshot(),
    };
    nodeElement.setPointerCapture(event.pointerId);
    nodeElement.classList.add('is-moving');
    selectNode(node.id);
    event.preventDefault();
    event.stopPropagation();
  });
  document.addEventListener('pointermove', (event) => {
    if (resourceDrag && resourceDrag.pointerId === event.pointerId) {
      const distance = Math.hypot(event.clientX - resourceDrag.startX, event.clientY - resourceDrag.startY);
      if (!resourceDrag.active && distance >= 6) {
        resourceDrag.active = true;
        resourceDrag.preview = makeResourceDragPreview(resourceDrag.source);
        document.body.classList.add('is-resource-dragging');
        resourceDrag.source.classList.add('selected', 'is-dragging');
      }
      if (resourceDrag.active) {
        updateResourceDragPreview(event);
        elements.sceneFrame.classList.toggle('is-drop-target', pointerIsOverScene(event));
      }
    }
    moveFontResize(event);
    moveCanvasNode(event);
  });
  document.addEventListener('pointerup', (event) => {
    if (resourceDrag?.pointerId === event.pointerId) {
      const shouldCreate = resourceDrag.active && pointerIsOverScene(event);
      const kind = resourceDrag.kind;
      const resourceId = resourceDrag.resourceId;
      const componentId = resourceDrag.componentId;
      const fontComponentId = resourceDrag.fontComponentId;
      const sourceItem = resourceDrag.source;
      clearResourceDrag();
      if (shouldCreate && kind === 'image') void addDroppedImage(resourceId, event, sourceItem);
      if (shouldCreate && kind === 'button') void addDroppedButton(componentId, event);
      if (shouldCreate && kind === 'font') addDroppedFont(fontComponentId, event);
    }
    if (canvasMove?.pointerId === event.pointerId) {
      const completedMove = canvasMove;
      completedMove.element.classList.remove('is-moving');
      canvasMove = null;
      clearAlignmentGuides();
      recordProjectHistoryFromSnapshot(completedMove.historyBefore, {
        historyLabel: `移动${getProjectHistoryNodeSubject(getNode(completedMove.nodeId))} ${getNode(completedMove.nodeId)?.name || ''}`.trim(),
      });
    }
    if (fontResize?.pointerId === event.pointerId) {
      const completedResize = fontResize;
      completedResize.element.classList.remove('is-resizing');
      fontResize = null;
      recordProjectHistoryFromSnapshot(completedResize.historyBefore, {
        historyLabel: `调整${getProjectHistoryNodeSubject(getNode(completedResize.nodeId))}尺寸 ${getNode(completedResize.nodeId)?.name || ''}`.trim(),
      });
    }
  });
  document.addEventListener('pointercancel', (event) => {
    if (resourceDrag?.pointerId === event.pointerId) clearResourceDrag();
    if (canvasMove?.pointerId === event.pointerId) {
      canvasMove.element.classList.remove('is-moving');
      canvasMove = null;
      clearAlignmentGuides();
    }
    if (fontResize?.pointerId === event.pointerId) {
      fontResize.element.classList.remove('is-resizing');
      fontResize = null;
    }
  });
  // 左下角是立即重检入口；绑定缺失或权限失效时会自动提供重新选择入口。
  elements.recheckResources.addEventListener('click', () => void recheckResourcesFromUser());
  elements.gridSelect.addEventListener('change', () => {
    canvasPreferences.setGridSize(elements.gridSelect.value);
    renderCanvasPreferences();
  });
  elements.gridMenu.addEventListener('toggle', () => {
    if (elements.gridMenu.open) {
      elements.snapMenu.removeAttribute('open');
      sceneMenuController?.close();
    }
  });
  elements.snapMenu.addEventListener('toggle', () => {
    if (elements.snapMenu.open) {
      elements.gridMenu.removeAttribute('open');
      sceneMenuController?.close();
    }
  });
  // [DIY停用-details toggle] 原生 details 已被显式场景菜单控制器取代；互斥行为由 onOpen 回调处理。
  /*
  elements.sceneDropdown?.addEventListener('toggle', () => {
    if (elements.sceneDropdown.open) {
      elements.gridMenu.removeAttribute('open');
      elements.snapMenu.removeAttribute('open');
    }
  });
  */
  elements.gridOpacity.addEventListener('input', () => {
    canvasPreferences.setGridOpacity(elements.gridOpacity.value);
    renderCanvasPreferences();
  });
  elements.gridInFront.addEventListener('change', () => {
    canvasPreferences.setGridInFront(elements.gridInFront.checked);
    renderCanvasPreferences();
  });
  function updateSnapModeFromControls() {
    const mode = elements.snapGridEnabled.checked
      ? (elements.snapControlsEnabled.checked ? 'both' : 'grid')
      : (elements.snapControlsEnabled.checked ? 'controls' : 'off');
    canvasPreferences.setSnapMode(mode);
    renderCanvasPreferences();
  }
  elements.snapGridEnabled.addEventListener('change', () => {
    updateSnapModeFromControls();
  });
  elements.snapControlsEnabled.addEventListener('change', () => {
    updateSnapModeFromControls();
  });
  elements.chooseXml.addEventListener('click', () => void chooseResourcesXml());
  elements.chooseImagesDirectory.addEventListener('click', () => void chooseImagesDirectory());
  elements.reloadBoundResources.addEventListener('click', () => void checkBoundResources({ requestPermission: true }));
  elements.xmlFileInput.addEventListener('change', () => {
    const [file] = elements.xmlFileInput.files;
    if (!file) return;
    pendingBinding = { ...pendingBinding, resourcesXmlHandle: null, resourcesXmlFile: file };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  });
  elements.imagesDirectoryInput.addEventListener('change', () => {
    const files = [...elements.imagesDirectoryInput.files];
    if (!files.length) return;
    const directoryName = files[0].webkitRelativePath?.split('/')[0] || 'images';
    pendingBinding = {
      ...pendingBinding,
      imagesDirectoryHandle: null,
      imagesFiles: files,
      imagesDirectoryName: directoryName,
    };
    updateBindingChoices();
    if (hasPendingBinding()) void checkBoundResources({ requestPermission: true });
  });
  elements.customImageInput.addEventListener('change', () => {
    importCustomImageFiles(elements.customImageInput.files);
    elements.customImageInput.value = '';
  });
  // 编辑器预留全页右键入口；当前不显示菜单也不执行动作。
  document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
  // 编辑器不需要浏览器原生的双击选词/选图，也不允许页面内图片被原生拖出。
  document.addEventListener('dblclick', (event) => {
    event.preventDefault();
  });
  document.addEventListener('dragstart', (event) => {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  });
  // 浏览器默认会把从资源管理器拖入的文件导航为新页面；全页禁止该默认行为。
  // 真实导入只由上方“自定义贴图”目录的 drop 处理器完成。
  document.addEventListener('dragover', (event) => {
    if (hasExternalFiles(event.dataTransfer)) event.preventDefault();
  });
  document.addEventListener('drop', (event) => {
    if (hasExternalFiles(event.dataTransfer)) event.preventDefault();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      // [DIY修复-Scenes 弹窗 Escape] dialog 打开时将 Escape 交给弹窗原生取消/关闭行为。
      if (elements.sceneCreateDialog?.open || elements.sceneRenameDialog?.open) return;
      closeCanvasDropdowns();
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target?.isContentEditable) return;
    if (!elements.buttonChildManager.hidden) {
      const increaseChildLayer = event.key === '+' || event.code === 'NumpadAdd' || (event.code === 'Equal' && event.shiftKey);
      const decreaseChildLayer = event.key === '-' || event.code === 'NumpadSubtract' || event.code === 'Minus';
      if (increaseChildLayer || decreaseChildLayer) {
        if (changeButtonChildLayerOrder(increaseChildLayer ? 1 : -1)) event.preventDefault();
        return;
      }
      if (event.key === 'Delete') {
        if (deleteSelectedButtonChild()) event.preventDefault();
        return;
      }
    }
    const key = event.key.toLowerCase();
    if (event.ctrlKey && !event.altKey && key === 'c') {
      if (copySelectedCanvasNode()) event.preventDefault();
      return;
    }
    if (event.ctrlKey && !event.altKey && key === 'v') {
      if (pasteCanvasNode()) event.preventDefault();
      return;
    }
    const increaseLayer = event.key === '+' || event.code === 'NumpadAdd' || (event.code === 'Equal' && event.shiftKey);
    const decreaseLayer = event.key === '-' || event.code === 'NumpadSubtract' || event.code === 'Minus';
    if (increaseLayer || decreaseLayer) {
      if (changeSelectedLayerOrder(increaseLayer ? 1 : -1)) event.preventDefault();
      return;
    }
    if (event.key !== 'Delete') return;
    if (!activeNodeId) return;
    event.preventDefault();
    deleteCanvasNode(activeNodeId);
  });
  // [工程主页主题] 两个入口只切换同一 body 状态，theme-preference.js 会统一保存选择。
  const toggleUiTheme = () => document.body.classList.toggle('light');
  elements.themeSwitch.addEventListener('click', toggleUiTheme);
  elements.projectHomeThemeSwitch.addEventListener('click', toggleUiTheme);
  window.addEventListener('beforeunload', () => {
    sceneImageUrls.forEach((url) => URL.revokeObjectURL(url));
    customAssetLibrary.revokeAll();
    shapeAssetLibrary.revokeAll();
    if (activeButtonDraft) buttonComponentLibrary.discardDraft(activeButtonDraft);
    buttonComponentLibrary.revokeAll();
  });
}

function updateCanvasWorkspaceWidth() {
  const panelMinimumWidth = 500;
  const availableWidth = Math.max(0, elements.workspace.clientWidth - panelMinimumWidth);
  const availableHeight = Math.max(0, elements.workspace.clientHeight - elements.canvasToolbar.offsetHeight - 16);
  const canvasWidth = Math.floor(Math.min(availableWidth, availableHeight * (4 / 3)));
  elements.workspace.style.setProperty('--scene-workspace-width', `${canvasWidth}px`);
}

renderResourceRoot();
variablePanelController.syncTabs();
renderSceneSelector();
renderSceneNodes();
renderCanvasPreferences();
attachEvents();
variablePanelController.attachEvents();
levelPanelController.attachEvents();
popupPanelController.attachEvents();
conditionEditorController.attachEvents();
// [DIY新增-工程历史事件初始化] 在既有编辑事件完成绑定后接入快照观察与快捷键。
attachProjectHistoryEvents();
attachProjectFileEvents();
updateProjectFileUi();
// [DIY工程文件-调试入口] 仅供浏览器控制台回归测试；直存走浏览器下载，不弹系统文件窗口，也不影响正式保存状态。
async function downloadProjectForDebug(name = 'DIYPackMaker-调试工程') {
  const fileName = ensureProjectFileName(name) ?? ensureProjectFileName('DIYPackMaker-调试工程');
  const projectDocument = await buildProjectDocument({
    snapshot: captureProjectHistorySnapshot(),
    customAssetLibrary,
    customFontLibrary,
    name: fileName.replace(PROJECT_FILE_EXTENSION, ''),
    projectInfo: currentProjectInfo,
    createdAt: currentProjectCreatedAt,
  });
  downloadProjectDocument(projectDocument, fileName);
  return Object.freeze({ fileName, format: projectDocument.format, version: projectDocument.version });
}

window.DIYPackMakerDebug = Object.assign(window.DIYPackMakerDebug ?? {}, {
  // 控制台：window.DIYPackMakerDebug.saveProject('可选文件名')，直接下载而不弹出文件资源管理器。
  saveProject: (name) => downloadProjectForDebug(name),
  exportProjectDocument: () => buildProjectDocument({
    snapshot: captureProjectHistorySnapshot(),
    customAssetLibrary,
    customFontLibrary,
    name: currentProjectName,
    projectInfo: currentProjectInfo,
    createdAt: currentProjectCreatedAt,
  }),
});
selectNode(activeNodeId);
new ResizeObserver(updateCanvasWorkspaceWidth).observe(elements.workspace);
// 画布 zoom/容器尺寸改变仅更新显示比例，不重建实例或修改任何逻辑数据。
new ResizeObserver(syncSceneButtonChildGeometry).observe(elements.sceneFrame);
new ResizeObserver(() => {
  if (activeButtonDraft) renderButtonLivePreview();
}).observe(elements.buttonLiveCanvas);
updateCanvasWorkspaceWidth();
/* [DIY停用-页面启动直接检查资源] 旧流程可能在系统字体读取弹窗上方叠加本地资源弹窗；现改为字体门禁完成后再恢复资源绑定。
void restoreSavedResourceBinding();
*/
// [DIY修复-首页先行] 系统字体读取窗口作为工程主页上的启动遮罩出现，避免先看到孤立门禁、
// 再突然切换到主页。原生资源恢复由字体读取成功后的 onContinue 串行触发。
void projectHomeController.open();
systemFontStartupController.open();
