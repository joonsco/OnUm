import React, { useEffect, useState } from 'react';
import { FolderPlus, ListMusic, X } from 'lucide-react';
import { PlaylistGroup } from '../types/music';

interface CreateCollectionModalProps {
  isOpen: boolean;
  kind: 'group' | 'playlist';
  groups: PlaylistGroup[];
  defaultGroupId?: string;
  onClose: () => void;
  onSubmit: (payload: {
    kind: 'group' | 'playlist';
    name: string;
    description: string;
    groupId?: string | null;
  }) => void;
}

export const CreateCollectionModal: React.FC<CreateCollectionModalProps> = ({
  isOpen,
  kind,
  groups,
  defaultGroupId,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [groupId, setGroupId] = useState<string>(defaultGroupId ?? '');

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setGroupId(defaultGroupId ?? '');
    }
  }, [isOpen, kind, defaultGroupId]);

  if (!isOpen) return null;

  const titles = {
    group: '새 리스트 그룹 만들기',
    playlist: '새 플레이리스트 만들기',
  };

  const placeholders = {
    group: '예: 마스터링 레퍼런스, 드라이브 모음',
    playlist: '예: 어쿠스틱 밤, 출근길 음악',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      kind,
      name: name.trim(),
      description: description.trim(),
      groupId: groupId || null,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#1B1E23] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
          <div className="flex items-center gap-2.5">
            {kind === 'group' && <FolderPlus className="w-4 h-4 text-[#F97316]" />}
            {kind === 'playlist' && <ListMusic className="w-4 h-4 text-[#F97316]" />}
            <h3 className="text-[15px] font-semibold text-white">{titles[kind]}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#8C93A1] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#A1A7B3] mb-1.5">
              이름
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={placeholders[kind]}
              autoFocus
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#121417] border border-white/[0.1] text-[14px] text-white placeholder-[#5B6270] focus:outline-none focus:border-[#F97316] transition-colors"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#A1A7B3] mb-1.5">
              설명 (선택)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="간단한 메모나 무드 설명을 입력하세요"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#121417] border border-white/[0.1] text-[14px] text-white placeholder-[#5B6270] focus:outline-none focus:border-[#F97316] transition-colors"
            />
          </div>

          {kind === 'playlist' && (
            <div>
              <label className="block text-[12px] font-medium text-[#A1A7B3] mb-1.5">
                상위 리스트 그룹 지정 (선택)
              </label>
              <select
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#121417] border border-white/[0.1] text-[14px] text-white focus:outline-none focus:border-[#F97316]"
              >
                <option value="">그룹 없음 (독립 플레이리스트)</option>
                {groups.map((grp) => (
                  <option key={grp.id} value={grp.id}>
                    {grp.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-[13px] font-medium text-[#A1A7B3] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-[13px] font-semibold bg-[#F97316] hover:bg-[#EA580C] text-white transition-colors"
            >
              생성하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
