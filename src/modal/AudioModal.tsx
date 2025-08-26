import { useState, useEffect } from "react";
import { Modal, Button } from "antd";
import myAudio from "../assets/audio.mp3";
import { AnimatedVisualizer } from "../components/AnimatedVisualizer";
import { useAudioPlayer } from "../hooks/useAudioPlayer";

export default function AudioModal() {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const { audioRef, isPlaying, error, play, reset } = useAudioPlayer();

  useEffect(() => {
    if (isModalOpen) {
      play();
    } else {
      reset();
    }
  }, [isModalOpen, play, reset]);

  const handleModalClose = () => {
    setIsModalOpen(false);
  };

  return (
    <div className="p-6">
      <Button 
        type="primary" 
        size="large"
        onClick={() => setIsModalOpen(true)}
      >
        Modalni ochish
      </Button>

      <Modal
        open={isModalOpen}
        onCancel={handleModalClose}
        footer={null}
        centered
        title="Audio Player"
        width={800}
        className="audio-modal"
      >
        <div className="space-y-6">
          {error && (
            <div className="text-red-500 text-sm bg-red-50 p-3 rounded">
              Error: {error}
            </div>
          )}
          
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <audio 
              ref={audioRef} 
              src={myAudio} 
              controls 
              className="w-full"
              preload="metadata"
              crossOrigin="anonymous"
            />
          </div>

          <div className="p-6 bg-gray-50 rounded-lg">
            <h3 className="text-sm font-medium text-gray-700 mb-4 text-center">
              {isPlaying ? "🎵 Audio Visualization" : "⏸️ Ready to Play"}
            </h3>
            <div className="flex justify-center">
              <AnimatedVisualizer
                audioRef={audioRef}
                isPlaying={isPlaying}
                width={300}
                height={100}
                barCount={9}
                barColor="#1890ff"
                dotColor="#1890ff"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}