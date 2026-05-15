'use client'

import { useCallback, useState, useEffect } from 'react'
import { useEditorStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Users,
  Globe,
  Clock,
  FileText,
  Plus,
  Search,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Link2,
  Trash2,
  Edit3,
  Zap,
  MapPin,
  Crown,
  Swords,
  Heart,
  BookOpen,
  Target,
  Flag,
  Circle,
  CheckCircle2,
  AlertCircle,
  Milestone,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  charactersDB,
  worldSettingsDB,
  outlinesDB,
  timelinesDB,
  type Character,
  type WorldSetting,
  type WorldSettingType,
  type Outline,
  type Timeline,
} from '@/lib/references-db'
import { v4 as uuidv4 } from 'uuid'

export default function ReferenceLibrary() {
  const [activeTab, setActiveTab] = useState('characters')
  const [searchQuery, setSearchQuery] = useState('')
  
  const currentNovel = useEditorStore((s) => s.currentNovel)

  return (
    <div className="h-full flex flex-col bg-card/30">
      {/* 头部 */}
      <div className="p-4 border-b border-border space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-foreground">创作资料库</h2>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-primary border-primary/30"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI 分析全文
          </Button>
        </div>
        
        {/* 搜索框 */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-background"
          />
        </div>
      </div>

      {/* 标签页 */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="grid grid-cols-4 mx-4 mt-3 bg-muted/50">
          <TabsTrigger value="characters" className="text-xs gap-1.5 data-[state=active]:bg-background">
            <Users className="h-3.5 w-3.5" />
            人物
          </TabsTrigger>
          <TabsTrigger value="world" className="text-xs gap-1.5 data-[state=active]:bg-background">
            <Globe className="h-3.5 w-3.5" />
            世界
          </TabsTrigger>
          <TabsTrigger value="timeline" className="text-xs gap-1.5 data-[state=active]:bg-background">
            <Clock className="h-3.5 w-3.5" />
            时间
          </TabsTrigger>
          <TabsTrigger value="outline" className="text-xs gap-1.5 data-[state=active]:bg-background">
            <FileText className="h-3.5 w-3.5" />
            大纲
          </TabsTrigger>
        </TabsList>

        {/* 人物标签页 - 档案卡片 + 关系网络 */}
        <TabsContent value="characters" className="flex-1 overflow-hidden mt-0 p-0">
          <CharactersPanel novelId={currentNovel?.id} searchQuery={searchQuery} />
        </TabsContent>

        {/* 世界观标签页 - 分类树形结构 */}
        <TabsContent value="world" className="flex-1 overflow-hidden mt-0 p-0">
          <WorldPanel novelId={currentNovel?.id} searchQuery={searchQuery} />
        </TabsContent>

        {/* 时间线标签页 - 可视化时间轴 */}
        <TabsContent value="timeline" className="flex-1 overflow-hidden mt-0 p-0">
          <TimelinePanel novelId={currentNovel?.id} searchQuery={searchQuery} />
        </TabsContent>

        {/* 大纲标签页 - 层级结构 */}
        <TabsContent value="outline" className="flex-1 overflow-hidden mt-0 p-0">
          <OutlinePanel novelId={currentNovel?.id} searchQuery={searchQuery} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ============================================
// 人物面板 - 档案卡片式设计
// ============================================
function CharactersPanel({ novelId, searchQuery }: { novelId?: string; searchQuery: string }) {
  const [characters, setCharacters] = useState<Character[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'relations'>('list')

  useEffect(() => {
    if (novelId) loadCharacters()
  }, [novelId])

  async function loadCharacters() {
    if (!novelId) return
    const data = await charactersDB.getByNovelId(novelId)
    setCharacters(data)
  }

  const filteredCharacters = characters.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.chineseName?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const selectedCharacter = characters.find(c => c.id === selectedId)

  // 按角色类型分组
  const mainChars = filteredCharacters.filter(c => c.role === 'protagonist' || c.role === 'main')
  const supportingChars = filteredCharacters.filter(c => c.role === 'supporting')
  const otherChars = filteredCharacters.filter(c => !c.role || (c.role !== 'protagonist' && c.role !== 'main' && c.role !== 'supporting'))

  async function handleAddCharacter() {
    if (!novelId) return
    const newChar: Character = {
      id: uuidv4(),
      novelId,
      name: '新角色',
      personality: [],
      background: '',
      keyInfo: {},
      relationships: [],
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await charactersDB.save(newChar)
    setCharacters([...characters, newChar])
    setSelectedId(newChar.id)
  }

  return (
    <div className="h-full flex">
      {/* 左侧：人物列表 */}
      <div className="w-48 border-r border-border flex flex-col">
        <div className="p-2 border-b border-border flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{characters.length} 个角色</span>
          <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleAddCharacter}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
        
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-3">
            {/* 主要角色 */}
            {mainChars.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1.5 px-1">
                  <Crown className="h-3 w-3 text-yellow-500" />
                  主要角色
                </div>
                {mainChars.map(char => (
                  <CharacterListItem 
                    key={char.id} 
                    character={char} 
                    selected={selectedId === char.id}
                    onClick={() => setSelectedId(char.id)}
                  />
                ))}
              </div>
            )}

            {/* 配角 */}
            {supportingChars.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1.5 px-1">
                  <Users className="h-3 w-3" />
                  配角
                </div>
                {supportingChars.map(char => (
                  <CharacterListItem 
                    key={char.id} 
                    character={char} 
                    selected={selectedId === char.id}
                    onClick={() => setSelectedId(char.id)}
                  />
                ))}
              </div>
            )}

            {/* 其他角色 */}
            {otherChars.length > 0 && (
              <div>
                <div className="text-xs text-muted-foreground mb-1.5 px-1">其他</div>
                {otherChars.map(char => (
                  <CharacterListItem 
                    key={char.id} 
                    character={char} 
                    selected={selectedId === char.id}
                    onClick={() => setSelectedId(char.id)}
                  />
                ))}
              </div>
            )}

            {characters.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                暂无角色
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* 右侧：角色详情档案卡 */}
      <div className="flex-1 overflow-hidden">
        {selectedCharacter ? (
          <CharacterProfile 
            character={selectedCharacter} 
            allCharacters={characters}
            onUpdate={loadCharacters} 
          />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">选择一个角色查看详情</p>
              <p className="text-xs mt-1">或点击 + 创建新角色</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function CharacterListItem({ character, selected, onClick }: { character: Character; selected: boolean; onClick: () => void }) {
  const roleIcon = character.role === 'protagonist' ? <Crown className="h-3 w-3 text-yellow-500" /> :
                   character.role === 'antagonist' ? <Swords className="h-3 w-3 text-red-500" /> :
                   null

  return (
    <button
      className={cn(
        "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors",
        selected ? "bg-primary/10 text-primary" : "hover:bg-accent/50"
      )}
      onClick={onClick}
    >
      <div className={cn(
        "h-7 w-7 rounded-full flex items-center justify-center text-xs font-medium shrink-0",
        selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      )}>
        {character.name.charAt(0)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm truncate">{character.name}</div>
      </div>
      {roleIcon}
    </button>
  )
}

function CharacterProfile({ character, allCharacters, onUpdate }: { character: Character; allCharacters: Character[]; onUpdate: () => void }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState(character)

  useEffect(() => {
    setEditData(character)
    setIsEditing(false)
  }, [character])

  async function handleSave() {
    await charactersDB.save({ ...editData, updatedAt: Date.now() })
    setIsEditing(false)
    onUpdate()
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4">
        {/* 档案卡头部 */}
        <div className="flex items-start gap-4">
          <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-2xl font-bold text-primary">
            {character.name.charAt(0)}
          </div>
          <div className="flex-1">
            {isEditing ? (
              <Input 
                value={editData.name} 
                onChange={e => setEditData({...editData, name: e.target.value})}
                className="text-xl font-bold h-auto py-1"
              />
            ) : (
              <h3 className="text-xl font-bold text-foreground">{character.name}</h3>
            )}
            {character.chineseName && (
              <p className="text-muted-foreground">{character.chineseName}</p>
            )}
            <div className="flex items-center gap-2 mt-1">
              {character.age && <span className="text-xs bg-muted px-2 py-0.5 rounded">{character.age}岁</span>}
              {character.role && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">{character.role}</span>}
            </div>
          </div>
          <div className="flex gap-1">
            {isEditing ? (
              <>
                <Button size="sm" onClick={handleSave}>保存</Button>
                <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)}>取消</Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => setIsEditing(true)}>
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>

        {/* 性格标签 */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">性格特征</div>
          {isEditing ? (
            <Input
              value={editData.personality.join(', ')}
              onChange={e => setEditData({...editData, personality: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
              placeholder="勇敢, 善良, 固执..."
            />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {character.personality.length > 0 ? (
                character.personality.map((trait, i) => (
                  <span key={i} className="px-2.5 py-1 bg-primary/10 text-primary text-xs rounded-full">
                    {trait}
                  </span>
                ))
              ) : (
                <span className="text-muted-foreground text-sm">未设置</span>
              )}
            </div>
          )}
        </div>

        {/* 外貌描述 */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">外貌特征</div>
          {isEditing ? (
            <Textarea
              value={editData.appearance || ''}
              onChange={e => setEditData({...editData, appearance: e.target.value})}
              placeholder="描述角色的外貌..."
              className="min-h-[60px]"
            />
          ) : (
            <p className="text-sm text-foreground/80 leading-relaxed">
              {character.appearance || <span className="text-muted-foreground">未设置</span>}
            </p>
          )}
        </div>

        {/* 背景故事 */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">背景故事</div>
          {isEditing ? (
            <Textarea
              value={editData.background}
              onChange={e => setEditData({...editData, background: e.target.value})}
              placeholder="描述角色的背景..."
              className="min-h-[100px]"
            />
          ) : (
            <p className="text-sm text-foreground/80 leading-relaxed">
              {character.background || <span className="text-muted-foreground">未设置</span>}
            </p>
          )}
        </div>

        {/* 人物关系 - 可视化 */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">人物关系</div>
          <div className="space-y-2">
            {character.relationships.length > 0 ? (
              character.relationships.map((rel, i) => {
                const relatedChar = allCharacters.find(c => c.name === rel.characterName)
                return (
                  <div key={i} className="flex items-center gap-3 p-2 bg-muted/30 rounded-lg">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                      {rel.characterName.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{rel.characterName}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        {rel.relationship === '敌人' ? <Swords className="h-3 w-3 text-red-500" /> :
                         rel.relationship === '恋人' ? <Heart className="h-3 w-3 text-pink-500" /> :
                         <Link2 className="h-3 w-3" />}
                        {rel.relationship}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-sm text-muted-foreground">暂无关系设定</p>
            )}
            <Button size="sm" variant="outline" className="w-full">
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              添加关系
            </Button>
          </div>
        </div>
      </div>
    </ScrollArea>
  )
}

// ============================================
// 世界观面板 - 百科树形结构
// ============================================
function WorldPanel({ novelId, searchQuery }: { novelId?: string; searchQuery: string }) {
  const [settings, setSettings] = useState<WorldSetting[]>([])
  const [expandedCategories, setExpandedCategories] = useState<Set<WorldSettingType>>(new Set(['magic', 'geography', 'culture', 'politics']))
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    if (novelId) loadSettings()
  }, [novelId])

  async function loadSettings() {
    if (!novelId) return
    const data = await worldSettingsDB.getByNovelId(novelId)
    setSettings(data)
  }

  // 预定义的世界观分类
  const categories: Array<{ id: WorldSettingType; name: string; icon: typeof Zap; description: string }> = [
    { id: 'magic', name: '力量体系', icon: Zap, description: '魔法、异能、科技等力量系统' },
    { id: 'geography', name: '地理环境', icon: MapPin, description: '地图、城市、地形等' },
    { id: 'culture', name: '文化习俗', icon: BookOpen, description: '语言、宗教、节日等' },
    { id: 'politics', name: '政治势力', icon: Crown, description: '国家、组织、派系等' },
    { id: 'history', name: '历史背景', icon: Clock, description: '重要历史事件' },
    { id: 'rules', name: '世界规则', icon: Target, description: '物理法则、限制条件' },
  ]

  const toggleCategory = (id: WorldSettingType) => {
    const next = new Set(expandedCategories)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpandedCategories(next)
  }

  const getSettingsByCategory = (categoryId: WorldSettingType) =>
    settings.filter(s => s.type === categoryId)

  async function handleAddSetting(categoryId: WorldSettingType) {
    if (!novelId) return
    const newSetting: WorldSetting = {
      id: uuidv4(),
      novelId,
      name: '新设定',
      type: categoryId,
      description: '',
      rules: [],
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await worldSettingsDB.save(newSetting)
    setSettings([...settings, newSetting])
    setSelectedId(newSetting.id)
  }

  const selectedSetting = settings.find(s => s.id === selectedId)

  return (
    <div className="h-full flex">
      {/* 左侧：分类树 */}
      <div className="w-56 border-r border-border flex flex-col">
        <div className="p-2 border-b border-border">
          <span className="text-xs text-muted-foreground">{settings.length} 条设定</span>
        </div>
        
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {categories.map(cat => {
              const items = getSettingsByCategory(cat.id)
              const isExpanded = expandedCategories.has(cat.id)
              const Icon = cat.icon
              
              return (
                <div key={cat.id}>
                  <button
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-accent/50 transition-colors text-left"
                    onClick={() => toggleCategory(cat.id)}
                  >
                    {isExpanded ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="flex-1 text-sm">{cat.name}</span>
                    <span className="text-xs text-muted-foreground">{items.length}</span>
                  </button>
                  
                  {isExpanded && (
                    <div className="ml-6 pl-2 border-l border-border space-y-0.5 py-1">
                      {items.map(item => (
                        <button
                          key={item.id}
                          className={cn(
                            "w-full text-left px-2 py-1 rounded text-sm transition-colors",
                            selectedId === item.id ? "bg-primary/10 text-primary" : "hover:bg-accent/50 text-foreground/80"
                          )}
                          onClick={() => setSelectedId(item.id)}
                        >
                          {item.name}
                        </button>
                      ))}
                      <button
                        className="w-full text-left px-2 py-1 rounded text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 flex items-center gap-1"
                        onClick={() => handleAddSetting(cat.id)}
                      >
                        <Plus className="h-3 w-3" />
                        添加
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </div>

      {/* 右侧：设定详情 */}
      <div className="flex-1 overflow-hidden">
        {selectedSetting ? (
          <WorldSettingDetail setting={selectedSetting} onUpdate={loadSettings} />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <Globe className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">选择一个设定查看详情</p>
              <p className="text-xs mt-1">或在左侧分类中添加新设定</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function WorldSettingDetail({ setting, onUpdate }: { setting: WorldSetting; onUpdate: () => void }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState(setting)

  useEffect(() => {
    setEditData(setting)
    setIsEditing(false)
  }, [setting])

  async function handleSave() {
    await worldSettingsDB.save({ ...editData, updatedAt: Date.now() })
    setIsEditing(false)
    onUpdate()
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-4">
        {/* 头部 */}
        <div className="flex items-start justify-between">
          <div>
            {isEditing ? (
              <Input
                value={editData.name}
                onChange={e => setEditData({...editData, name: e.target.value})}
                className="text-lg font-bold"
              />
            ) : (
              <h3 className="text-lg font-bold text-foreground">{setting.name}</h3>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">{setting.type}</p>
          </div>
          <div className="flex gap-1">
            {isEditing ? (
              <>
                <Button size="sm" onClick={handleSave}>保存</Button>
                <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)}>取消</Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => setIsEditing(true)}>
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>

        {/* 描述 */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">详细描述</div>
          {isEditing ? (
            <Textarea
              value={editData.description}
              onChange={e => setEditData({...editData, description: e.target.value})}
              placeholder="描述这个设定..."
              className="min-h-[120px]"
            />
          ) : (
            <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
              {setting.description || <span className="text-muted-foreground">未设置</span>}
            </p>
          )}
        </div>

        {/* 规则约束 */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">规则与约束</div>
          <div className="space-y-2">
            {setting.rules && setting.rules.length > 0 ? (
              setting.rules.map((rule, i) => (
                <div key={i} className="flex items-start gap-2 p-2 bg-destructive/5 border border-destructive/20 rounded-md">
                  <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  <span className="text-sm">{rule}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">暂无规则约束</p>
            )}
            <Button size="sm" variant="outline" className="w-full">
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              添加规则
            </Button>
          </div>
        </div>
      </div>
    </ScrollArea>
  )
}

// ============================================
// 时间线面板 - 可视化时间轴
// ============================================
function TimelinePanel({ novelId, searchQuery }: { novelId?: string; searchQuery: string }) {
  const [timelines, setTimelines] = useState<Timeline[]>([])
  const [selectedTimelineId, setSelectedTimelineId] = useState<string | null>(null)

  useEffect(() => {
    if (novelId) loadTimelines()
  }, [novelId])

  async function loadTimelines() {
    if (!novelId) return
    const data = await timelinesDB.getByNovelId(novelId)
    setTimelines(data)
    if (data.length > 0 && !selectedTimelineId) {
      setSelectedTimelineId(data[0].id)
    }
  }

  async function handleAddTimeline() {
    if (!novelId) return
    const newTimeline: Timeline = {
      id: uuidv4(),
      novelId,
      title: '新时间线',
      events: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await timelinesDB.save(newTimeline)
    setTimelines([...timelines, newTimeline])
    setSelectedTimelineId(newTimeline.id)
  }

  const selectedTimeline = timelines.find(t => t.id === selectedTimelineId)

  return (
    <div className="h-full flex flex-col">
      {/* 时间线选择器 */}
      <div className="p-3 border-b border-border flex items-center gap-2">
        <ScrollArea className="flex-1 overflow-x-auto">
          <div className="flex gap-2">
            {timelines.map(t => (
              <button
                key={t.id}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors",
                  selectedTimelineId === t.id 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted hover:bg-muted/80"
                )}
                onClick={() => setSelectedTimelineId(t.id)}
              >
                {t.title}
              </button>
            ))}
          </div>
        </ScrollArea>
        <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={handleAddTimeline}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* 时间轴可视化 */}
      <ScrollArea className="flex-1">
        {selectedTimeline ? (
          <TimelineVisualization timeline={selectedTimeline} onUpdate={loadTimelines} />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground p-4">
            <div className="text-center">
              <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">创建一个时间线开始记录事件</p>
              <Button size="sm" className="mt-3" onClick={handleAddTimeline}>
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                创建时间线
              </Button>
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

function TimelineVisualization({ timeline, onUpdate }: { timeline: Timeline; onUpdate: () => void }) {
  const sortedEvents = [...timeline.events].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  async function handleAddEvent() {
    const newEvent = {
      date: '第X天',
      event: '新事件',
      order: timeline.events.length,
      importance: 'normal' as const,
    }
    const updated = { ...timeline, events: [...timeline.events, newEvent], updatedAt: Date.now() }
    await timelinesDB.save(updated)
    onUpdate()
  }

  return (
    <div className="p-4">
      {sortedEvents.length > 0 ? (
        <div className="relative">
          {/* 中央轴线 */}
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary/50 via-primary to-primary/50 -translate-x-1/2" />
          
          <div className="space-y-6">
            {sortedEvents.map((event, index) => {
              const isLeft = index % 2 === 0
              
              return (
                <div key={index} className={cn("flex items-center gap-4", isLeft ? "flex-row" : "flex-row-reverse")}>
                  {/* 事件卡片 */}
                  <div className={cn("w-[calc(50%-24px)]", isLeft ? "text-right" : "text-left")}>
                    <div className={cn(
                      "inline-block p-3 rounded-lg border bg-background",
                      event.importance === 'high' ? "border-primary bg-primary/5" :
                      event.importance === 'medium' ? "border-yellow-500/50 bg-yellow-500/5" :
                      "border-border"
                    )}>
                      <div className="text-xs font-mono text-primary mb-1">{event.date}</div>
                      <div className="text-sm">{event.event}</div>
                      {event.chapter && (
                        <div className="text-xs text-muted-foreground mt-1">第 {event.chapter} 章</div>
                      )}
                    </div>
                  </div>
                  
                  {/* 时间点 */}
                  <div className={cn(
                    "w-4 h-4 rounded-full border-2 border-background z-10 shrink-0",
                    event.importance === 'high' ? "bg-primary" :
                    event.importance === 'medium' ? "bg-yellow-500" :
                    "bg-muted-foreground"
                  )} />
                  
                  {/* 占位 */}
                  <div className="w-[calc(50%-24px)]" />
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">暂无事件</p>
        </div>
      )}
      
      <Button size="sm" variant="outline" className="w-full mt-4" onClick={handleAddEvent}>
        <Plus className="h-3.5 w-3.5 mr-1.5" />
        添加事件
      </Button>
    </div>
  )
}

// ============================================
// 大纲面板 - 层级结构（幕/章/场景）
// ============================================
function OutlinePanel({ novelId, searchQuery }: { novelId?: string; searchQuery: string }) {
  const [outlines, setOutlines] = useState<Outline[]>([])
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const loadOutlines = useCallback(async () => {
    if (!novelId) return
    const data = await outlinesDB.getByNovelId(novelId)
    setOutlines(data)
  }, [novelId])

  useEffect(() => {
    if (novelId) loadOutlines()
  }, [novelId, loadOutlines])

  // 按层级组织大纲
  const acts = outlines.filter(o => o.level === 'act').sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const getChaptersForAct = (actId: string) => outlines.filter(o => o.level === 'chapter' && o.parentId === actId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const getScenesForChapter = (chapterId: string) => outlines.filter(o => o.level === 'scene' && o.parentId === chapterId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  const toggleExpand = (id: string) => {
    const next = new Set(expandedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpandedIds(next)
  }

  async function handleAddAct() {
    if (!novelId) return
    const newAct: Outline = {
      id: uuidv4(),
      novelId,
      title: `第${acts.length + 1}幕`,
      level: 'act',
      summary: '',
      order: acts.length,
      status: 'todo',
      keyPlots: [],
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await outlinesDB.save(newAct)
    setOutlines([...outlines, newAct])
  }

  async function handleAddChapter(actId: string) {
    if (!novelId) return
    const chapters = getChaptersForAct(actId)
    const newChapter: Outline = {
      id: uuidv4(),
      novelId,
      parentId: actId,
      title: `第${chapters.length + 1}章`,
      level: 'chapter',
      summary: '',
      order: chapters.length,
      status: 'todo',
      keyPlots: [],
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await outlinesDB.save(newChapter)
    setOutlines([...outlines, newChapter])
  }

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'done': return <CheckCircle2 className="h-4 w-4 text-green-500" />
      case 'writing': return <Circle className="h-4 w-4 text-yellow-500 fill-yellow-500" />
      default: return <Circle className="h-4 w-4 text-muted-foreground" />
    }
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-2">
        {acts.length > 0 ? (
          <>
            {acts.map(act => {
              const chapters = getChaptersForAct(act.id)
              const isExpanded = expandedIds.has(act.id)
              
              return (
                <div key={act.id} className="border border-border rounded-lg overflow-hidden">
                  {/* 幕标题 */}
                  <button
                    className="w-full flex items-center gap-3 p-3 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
                    onClick={() => toggleExpand(act.id)}
                  >
                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <Flag className="h-4 w-4 text-primary" />
                    <span className="font-medium flex-1">{act.title}</span>
                    {getStatusIcon(act.status)}
                    <span className="text-xs text-muted-foreground">{chapters.length} 章</span>
                  </button>
                  
                  {/* 章节列表 */}
                  {isExpanded && (
                    <div className="border-t border-border">
                      {chapters.map(chapter => {
                        const scenes = getScenesForChapter(chapter.id)
                        const isChapterExpanded = expandedIds.has(chapter.id)
                        
                        return (
                          <div key={chapter.id}>
                            <button
                              className="w-full flex items-center gap-3 px-3 py-2 pl-8 hover:bg-accent/50 transition-colors text-left border-b border-border last:border-b-0"
                              onClick={() => toggleExpand(chapter.id)}
                            >
                              {scenes.length > 0 ? (
                                isChapterExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />
                              ) : (
                                <div className="w-3.5" />
                              )}
                              <Milestone className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-sm flex-1">{chapter.title}</span>
                              {getStatusIcon(chapter.status)}
                            </button>
                            
                            {/* 场景列表 */}
                            {isChapterExpanded && scenes.length > 0 && (
                              <div className="bg-muted/20 border-t border-border">
                                {scenes.map(scene => (
                                  <div key={scene.id} className="flex items-center gap-3 px-3 py-1.5 pl-14 text-sm text-foreground/70">
                                    <Circle className="h-2 w-2" />
                                    {scene.title}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                      
                      <button
                        className="w-full flex items-center gap-2 px-3 py-2 pl-8 text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
                        onClick={() => handleAddChapter(act.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        添加章节
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">还没有创建大纲</p>
            <p className="text-xs mt-1">按幕-章-场景组织你的故事结构</p>
          </div>
        )}
        
        <Button variant="outline" className="w-full" onClick={handleAddAct}>
          <Plus className="h-4 w-4 mr-2" />
          添加新幕
        </Button>
      </div>
    </ScrollArea>
  )
}
